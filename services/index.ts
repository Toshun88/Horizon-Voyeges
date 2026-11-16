import {
  MockFlightProvider,
  MockHotelProvider,
  MockBusProvider,
  MockLaunchProvider,
  MockPaymentProvider,
  MockNotificationProvider,
  MockTrainProvider,
  MockStorageProvider,
} from './mockAdapters';
import { CompositeFlightProvider } from './flights/compositeFlightProvider';
import { CompositeHotelProvider } from './hotels/compositeHotelProvider';
import { CompositePaymentProvider } from './payments/compositePaymentProvider';
import { CompositeNotificationProvider } from './notifications/compositeNotificationProvider';

export const flightProvider = new CompositeFlightProvider();
export const hotelProvider = new CompositeHotelProvider();
export const busProvider = new MockBusProvider();
export const launchProvider = new MockLaunchProvider();
export const paymentProvider = new CompositePaymentProvider();
export const notificationProvider = new CompositeNotificationProvider();
export const trainProvider = new MockTrainProvider();
export const storageProvider = new MockStorageProvider();

export * from './interfaces';
export {
  MockFlightProvider,
  MockHotelProvider,
  MockBusProvider,
  MockLaunchProvider,
  MockPaymentProvider,
  MockNotificationProvider,
  MockTrainProvider,
  MockStorageProvider,
};
