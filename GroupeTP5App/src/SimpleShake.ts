import {NativeEventEmitter, NativeModules} from 'react-native';

const {SimpleShake} = NativeModules;

const shakeEmitter = new NativeEventEmitter(SimpleShake);

const simpleShakeModule = {
  startListening: () => {
    SimpleShake?.startListening?.();
  },
  stopListening: () => {
    SimpleShake?.stopListening?.();
  },
  addListener: (callback: () => void) => {
    return shakeEmitter.addListener('onShake', callback);
  },
};

export default simpleShakeModule;
