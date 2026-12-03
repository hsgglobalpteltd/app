import React, { useState } from 'react';
import { Box, Center, Loader, PinInput, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useAuth } from '../core/context/AuthContext';

export const PinAuthOverlay: React.FC = () => {
  const [pin, setPin] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { loginWithPin } = useAuth();

  const handlePinChange = async (val: string) => {
    setPin(val);
    setIsError(false);

    if (val.length === 4) {
      setIsSubmitting(true);
      const result = await loginWithPin(val);
      setIsSubmitting(false);

      if (!result.success) {
        setIsError(true);
        notifications.show({
          color: 'red',
          title: 'Login Failed',
          message: 'Invalid PIN. Please try again.',
        });
        window.setTimeout(() => {
          setPin('');
          setIsError(false);
        }, 500);
      }
    }
  };

  return (
    <Box
      pos="fixed"
      inset={0}
      bg="#F8FAFC"
      style={{ zIndex: 10000, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
      px="lg"
    >
      <Center style={{ flex: 1 }}>
        <Stack align="center" gap="md" w="100%" maw={320}>
          <img
            src="/logo-official.png"
            alt="HSG Global"
            style={{ width: 168, height: 'auto', objectFit: 'contain', marginBottom: 8 }}
          />

          <Text size="xs" fw={700} c="dimmed" tt="uppercase" style={{ letterSpacing: '0.08em' }}>
            Enter 4-Digit PIN
          </Text>

          <PinInput
            length={4}
            type="number"
            inputMode="numeric"
            oneTimeCode
            autoFocus
            size="lg"
            value={pin}
            error={isError}
            disabled={isSubmitting}
            onChange={(val) => void handlePinChange(val)}
          />

          {isSubmitting && <Loader size="xs" mt="xs" />}
        </Stack>
      </Center>

      <Text size="xs" c="dimmed" ta="center" pb="lg">
        HSG Global
      </Text>
    </Box>
  );
};
