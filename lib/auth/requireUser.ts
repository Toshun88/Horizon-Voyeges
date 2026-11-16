import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from './session';

export class AuthRequiredError extends Error {
  statusCode: number;
  constructor(message = 'Authentication required. Please log in or create an account to proceed.') {
    super(message);
    this.name = 'AuthRequiredError';
    this.statusCode = 401;
  }
}

/**
 * Server-side helper for route handlers and server actions.
 * Throws AuthRequiredError (401) if no active, valid session is found.
 */
export async function requireUser(req?: Request | NextRequest) {
  const session = await getCurrentSession(req);

  if (!session || !session.user) {
    throw new AuthRequiredError('Authentication required. Please log in to complete your booking.');
  }

  if (session.user.status !== 'ACTIVE') {
    throw new AuthRequiredError('Your account has been suspended. Please contact customer support.');
  }

  return {
    session,
    user: session.user,
    userId: session.userId,
    role: session.user.role,
  };
}

/**
 * Convenience helper returning { user, session, errorResponse }
 * If unauthenticated, errorResponse is a pre-formed 401 NextResponse ready to return.
 */
export async function getAuthenticatedUserOr401(req?: Request | NextRequest) {
  const session = await getCurrentSession(req);

  if (!session || !session.user) {
    return {
      errorResponse: NextResponse.json(
        {
          success: false,
          error: 'Authentication required. Please log in or create an account to proceed with booking.',
          code: 'AUTH_REQUIRED',
        },
        { status: 401 }
      ),
      user: null,
      session: null,
      userId: null,
    };
  }

  if (session.user.status !== 'ACTIVE') {
    return {
      errorResponse: NextResponse.json(
        {
          success: false,
          error: 'Account suspended. You cannot hold seats or create bookings.',
          code: 'ACCOUNT_SUSPENDED',
        },
        { status: 403 }
      ),
      user: null,
      session: null,
      userId: null,
    };
  }

  return {
    errorResponse: null,
    user: session.user,
    session,
    userId: session.userId,
  };
}
