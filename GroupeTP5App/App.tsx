import React, {useEffect, useRef, useState} from 'react';
import {
  Alert,
  AppState,
  AppStateStatus,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import ReactNativeBiometrics from 'react-native-biometrics';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import SimpleShake from './src/SimpleShake';

const rnBiometrics = new ReactNativeBiometrics({allowDeviceCredentials: true});

function getTodayRule() {
  const today = new Date();
  const jsDay = today.getDay();
  const dayNumber = jsDay === 0 ? 7 : jsDay;
  const requiredShakes = (dayNumber * dayNumber) % 5;

  return {
    dayLabel: today.toLocaleDateString('fr-FR', {weekday: 'long'}) || 'jour',
    dayNumber,
    requiredShakes,
  };
}

function App() {
  const [todayRule] = useState(() => getTodayRule());
  const [shakeCount, setShakeCount] = useState(0);
  const [isUnlocked, setIsUnlocked] = useState(
    todayRule.requiredShakes === 0,
  );
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [message, setMessage] = useState(
    todayRule.requiredShakes === 0
      ? "Aujourd'hui l'application est deja deverrouillee."
      : `Secoue ${todayRule.requiredShakes} fois pour deverrouiller l'application.`,
  );
  const [lastUnlockMode, setLastUnlockMode] = useState('Aucune');
  const appState = useRef(AppState.currentState);
  const isAuthenticating = useRef(false);

  const progress =
    todayRule.requiredShakes === 0
      ? 1
      : Math.min(shakeCount / todayRule.requiredShakes, 1);

  useEffect(() => {
    rnBiometrics
      .isSensorAvailable()
      .then(({available}) => {
        setBiometricAvailable(available);
      })
      .catch(() => {
        setBiometricAvailable(false);
      });
  }, []);

  useEffect(() => {
    const lockApplication = (lockMessage: string) => {
      setIsUnlocked(todayRule.requiredShakes === 0);
      setShakeCount(0);
      setMessage(lockMessage);
      setLastUnlockMode('Aucune');
    };

    const unlockWithDevice = async () => {
      if (!biometricAvailable || isAuthenticating.current) {
        return;
      }

      isAuthenticating.current = true;

      try {
        const {success} = await rnBiometrics.simplePrompt({
          promptMessage: "Confirme le deverrouillage de l'application",
          cancelButtonText: 'Annuler',
        });

        if (success) {
          setIsUnlocked(true);
          setMessage(
            "Application deverrouillee avec l'authentification du telephone.",
          );
          setLastUnlockMode('Telephone');
        } else {
          setMessage(
            `Telephone reverrouille. Secoue ${todayRule.requiredShakes} fois ou utilise le telephone.`,
          );
        }
      } catch {
        setMessage(
          `Echec du deverrouillage par le telephone. Secoue ${todayRule.requiredShakes} fois pour entrer.`,
        );
      } finally {
        isAuthenticating.current = false;
      }
    };

    const subscription = AppState.addEventListener(
      'change',
      (nextAppState: AppStateStatus) => {
        const previousState = appState.current;

        if (
          previousState === 'active' &&
          (nextAppState === 'background' || nextAppState === 'inactive')
        ) {
          lockApplication(
            `Telephone verrouille ou application quittée. Secoue ${todayRule.requiredShakes} fois ou utilise le telephone pour revenir.`,
          );
        }

        if (
          (previousState === 'background' || previousState === 'inactive') &&
          nextAppState === 'active' &&
          !isUnlocked
        ) {
          unlockWithDevice().catch(() => {
            setMessage(
              `Echec du deverrouillage par le telephone. Secoue ${todayRule.requiredShakes} fois pour entrer.`,
            );
          });
        }

        appState.current = nextAppState;
      },
    );

    return () => {
      subscription.remove();
    };
  }, [biometricAvailable, isUnlocked, todayRule.requiredShakes]);

  useEffect(() => {
    if (todayRule.requiredShakes === 0 || isUnlocked) {
      return;
    }

    SimpleShake.startListening();

    const subscription = SimpleShake.addListener(() => {
      setShakeCount(previousCount => {
        const nextCount = previousCount + 1;

        if (nextCount >= todayRule.requiredShakes) {
          setIsUnlocked(true);
          setMessage('Application deverrouillee avec succes.');
          setLastUnlockMode('Secousses');
          Alert.alert('Succes', "L'application est deverrouillee.");
        } else {
          setMessage(
            `Encore ${todayRule.requiredShakes - nextCount} secousse(s).`,
          );
        }

        return nextCount;
      });
    });

    return () => {
      subscription.remove();
      SimpleShake.stopListening();
    };
  }, [isUnlocked, todayRule.requiredShakes]);

  const handleBiometricUnlock = async () => {
    if (!biometricAvailable || isAuthenticating.current) {
      return;
    }

    isAuthenticating.current = true;

    try {
      const {success} = await rnBiometrics.simplePrompt({
        promptMessage: "Confirme le deverrouillage de l'application",
        cancelButtonText: 'Annuler',
      });

      if (success) {
        setIsUnlocked(true);
        setMessage("Application deverrouillee avec l'authentification du telephone.");
        setLastUnlockMode('Telephone');
      } else {
        setMessage(
          `Telephone reverrouille. Secoue ${todayRule.requiredShakes} fois ou utilise le telephone.`,
        );
      }
    } catch {
      setMessage(
        `Echec du deverrouillage par le telephone. Secoue ${todayRule.requiredShakes} fois pour entrer.`,
      );
    } finally {
      isAuthenticating.current = false;
    }
  };

  const handleReset = () => {
    setIsUnlocked(todayRule.requiredShakes === 0);
    setShakeCount(0);
    setLastUnlockMode('Aucune');
    setMessage(
      todayRule.requiredShakes === 0
        ? "Aujourd'hui l'application est deja deverrouillee."
        : `Secoue ${todayRule.requiredShakes} fois pour deverrouiller l'application.`,
    );
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#07111f" />

        <View style={styles.backgroundGlowTop} />
        <View style={styles.backgroundGlowBottom} />

        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.badge}>GROUPE TP5</Text>
            <Text style={styles.title}>ShakeLock</Text>
            <Text style={styles.subtitle}>
              Le verrou de l'application se referme quand le telephone se
              verrouille, puis peut se rouvrir avec le telephone.
            </Text>
          </View>

          <View style={styles.heroCard}>
            <View
              style={[
                styles.lockCircle,
                isUnlocked ? styles.lockCircleOpen : styles.lockCircleLocked,
              ]}>
              <Text style={styles.lockEmoji}>{isUnlocked ? 'UNLOCK' : 'LOCK'}</Text>
            </View>

            <Text style={styles.heroState}>
              {isUnlocked ? 'Application ouverte' : 'Application verrouillee'}
            </Text>
            <Text style={styles.heroMessage}>{message}</Text>

            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, {width: `${progress * 100}%`}]} />
            </View>

            <View style={styles.statRow}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Jour</Text>
                <Text style={styles.statValue}>{todayRule.dayLabel}</Text>
              </View>

              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Objectif</Text>
                <Text style={styles.statValue}>{todayRule.requiredShakes}</Text>
              </View>

              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Dernier acces</Text>
                <Text style={styles.statValue}>{lastUnlockMode}</Text>
              </View>
            </View>

            <View style={styles.counterPill}>
              <Text style={styles.counterText}>
                Secousses detectees : {shakeCount}
              </Text>
            </View>
          </View>

          <View style={styles.actionCard}>
            <Text style={styles.sectionTitle}>Acces rapide</Text>

            <Pressable
              style={[
                styles.primaryButton,
                !biometricAvailable && styles.buttonDisabled,
              ]}
              disabled={!biometricAvailable}
              onPress={handleBiometricUnlock}>
              <Text style={styles.primaryButtonText}>
                Deverrouiller avec le telephone
              </Text>
            </Pressable>

            <Pressable style={styles.secondaryButton} onPress={handleReset}>
              <Text style={styles.secondaryButtonText}>Reinitialiser</Text>
            </Pressable>

            <Text style={styles.smallNote}>
              Ici, le telephone sert a valider le retour dans l'application.
              Le vrai verrou Android reste gere par le systeme.
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#07111f',
  },
  backgroundGlowTop: {
    position: 'absolute',
    top: -120,
    right: -80,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: '#1d4ed8',
    opacity: 0.24,
  },
  backgroundGlowBottom: {
    position: 'absolute',
    bottom: -100,
    left: -70,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: '#14b8a6',
    opacity: 0.2,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 24,
    justifyContent: 'space-between',
  },
  header: {
    gap: 8,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#0f1b31',
    color: '#7dd3fc',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
  },
  title: {
    color: '#f8fafc',
    fontSize: 36,
    fontWeight: '800',
  },
  subtitle: {
    color: '#cbd5e1',
    fontSize: 16,
    lineHeight: 22,
  },
  heroCard: {
    backgroundColor: '#0f172a',
    borderRadius: 28,
    padding: 22,
    borderWidth: 1,
    borderColor: '#1e293b',
    gap: 16,
  },
  lockCircle: {
    alignSelf: 'center',
    width: 124,
    height: 124,
    borderRadius: 62,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  lockCircleLocked: {
    backgroundColor: '#1e293b',
    borderColor: '#334155',
  },
  lockCircleOpen: {
    backgroundColor: '#0f3d2e',
    borderColor: '#14b8a6',
  },
  lockEmoji: {
    color: '#f8fafc',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heroState: {
    textAlign: 'center',
    color: '#f8fafc',
    fontSize: 24,
    fontWeight: '800',
  },
  heroMessage: {
    textAlign: 'center',
    color: '#bfdbfe',
    fontSize: 15,
    lineHeight: 22,
  },
  progressTrack: {
    height: 14,
    borderRadius: 999,
    backgroundColor: '#162338',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#38bdf8',
  },
  statRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#111c31',
    borderRadius: 18,
    padding: 14,
    gap: 4,
  },
  statLabel: {
    color: '#94a3b8',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  statValue: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '700',
  },
  counterPill: {
    alignSelf: 'center',
    backgroundColor: '#0b2440',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  counterText: {
    color: '#e0f2fe',
    fontSize: 14,
    fontWeight: '700',
  },
  actionCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 28,
    padding: 22,
    gap: 14,
  },
  sectionTitle: {
    color: '#0f172a',
    fontSize: 20,
    fontWeight: '800',
  },
  primaryButton: {
    backgroundColor: '#0f172a',
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: '#e0f2fe',
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#0c4a6e',
    fontSize: 16,
    fontWeight: '700',
  },
  buttonDisabled: {
    backgroundColor: '#94a3b8',
  },
  smallNote: {
    color: '#475569',
    fontSize: 13,
    lineHeight: 19,
  },
});

export default App;
