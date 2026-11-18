import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getActiveAIProvider } from '@/lib/ai-planner/providers';
import { checkAIGuardrails, recordAIUsage } from '@/lib/ai-planner/guardrails';
import { getCurrentSession } from '@/lib/auth/session';
import { sanitizeUserPrompt } from '@/lib/ai-planner/prompts';
import { z } from 'zod';

const ChatRequestSchema = z.object({
  conversationId: z.string().optional(),
  destination: z.string().optional(),
  message: z.string().trim().min(1).max(1000),
  stream: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    const userId = session?.userId || null;
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || '127.0.0.1';
    const clientSessionId = req.cookies.get('hv_session')?.value || `anon_${ip}`;

    const guardrail = await checkAIGuardrails({
      userId,
      ipAddress: ip,
      estimatedTokens: 1000,
    });

    if (!guardrail.allowed) {
      return NextResponse.json(
        { success: false, error: guardrail.reason || 'AI chat limit exceeded.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parseResult = ChatRequestSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid chat message.' },
        { status: 400 }
      );
    }

    const { message, destination, stream } = parseResult.data;
    let conversationId = parseResult.data.conversationId;

    // 1. Sanitize user input against prompt injection & PII
    const cleanUserPrompt = sanitizeUserPrompt(message);

    // 2. Locate or create PlannerConversation
    let conversation = conversationId
      ? await prisma.plannerConversation.findUnique({ where: { id: conversationId } })
      : null;

    if (!conversation) {
      conversation = await prisma.plannerConversation.create({
        data: {
          userId,
          sessionId: clientSessionId,
          destination: destination || 'Bangladesh',
          title: cleanUserPrompt.slice(0, 40) + '...',
        },
      });
      conversationId = conversation.id;
    }

    // 3. Save User Message
    await prisma.plannerMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'user',
        content: cleanUserPrompt,
      },
    });

    const provider = getActiveAIProvider();

    // 4. If streaming requested via Server-Sent Events (SSE)
    if (stream) {
      const encoder = new TextEncoder();
      const readable = new ReadableStream({
        async start(controller) {
          try {
            let fullReply = '';
            await provider.streamChat(
              [{ role: 'user', content: cleanUserPrompt }],
              { destination, userId },
              (chunk: string) => {
                fullReply += chunk;
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ chunk })}\n\n`));
              }
            );

            // Save assistant message to DB
            if (conversation) {
              await prisma.plannerMessage.create({
                data: {
                  conversationId: conversation.id,
                  role: 'assistant',
                  content: fullReply,
                  model: provider.name,
                  tokens: Math.round(fullReply.length / 4),
                },
              });
            }

            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ done: true, conversationId: conversation?.id })}\n\n`)
            );
            controller.close();
          } catch (err) {
            controller.error(err);
          }
        },
      });

      return new Response(readable, {
        headers: {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
        },
      });
    }

    // 5. Standard non-streaming JSON response
    let assistantReply = '';
    await provider.streamChat(
      [{ role: 'user', content: cleanUserPrompt }],
      { destination, userId },
      (chunk) => {
        assistantReply += chunk;
      }
    );

    const savedMsg = await prisma.plannerMessage.create({
      data: {
        conversationId: conversation.id,
        role: 'assistant',
        content: assistantReply,
        model: provider.name,
        tokens: Math.round(assistantReply.length / 4),
      },
    });

    await recordAIUsage({
      userId,
      ipAddress: ip,
      tokensUsed: 800,
      model: provider.name,
    });

    return NextResponse.json({
      success: true,
      conversationId: conversation.id,
      messageId: savedMsg.id,
      reply: assistantReply,
    });
  } catch (err: any) {
    console.error('[API: /api/planner/chat] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Chat service encountered an error.' },
      { status: 500 }
    );
  }
}
