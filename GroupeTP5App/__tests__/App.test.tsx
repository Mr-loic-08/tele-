/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('../src/SimpleShake', () => ({
  startListening: jest.fn(),
  stopListening: jest.fn(),
  addListener: () => ({
    remove: jest.fn(),
  }),
}));

jest.mock('react-native-biometrics', () => {
  return jest.fn().mockImplementation(() => ({
    isSensorAvailable: jest.fn().mockResolvedValue({available: true}),
    simplePrompt: jest.fn().mockResolvedValue({success: true}),
  }));
});

test(
  'renders correctly',
  async () => {
  await ReactTestRenderer.act(async () => {
    ReactTestRenderer.create(<App />);
    await Promise.resolve();
  });
  },
  20000,
);
