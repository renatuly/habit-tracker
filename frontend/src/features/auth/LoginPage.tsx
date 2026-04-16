import { FormEvent, useState } from "react";
import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Heading,
  Input,
  Link,
  Text,
  VStack,
} from "@chakra-ui/react";
import { Link as RouterLink, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from ?? "/app/dashboard";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login({ username, password });
    } catch (err) {
      setError("Invalid credentials or server error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Flex minH="100vh" align="center" justify="center" bg="gray.50" px={4}>
      <Box bg="white" p={8} rounded="lg" shadow="md" w="100%" maxW="400px">
        <VStack as="form" spacing={4} align="stretch" onSubmit={handleSubmit}>
          <Heading size="md" textAlign="center" mb={2}>
            Sign in to Habit Tracker
          </Heading>
          <Text fontSize="sm" color="gray.500" textAlign="center">
            You will be redirected to: {from}
          </Text>
          {error && (
            <Text color="red.500" fontSize="sm">
              {error}
            </Text>
          )}
          <FormControl isRequired>
            <FormLabel>Username</FormLabel>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="your_username"
            />
          </FormControl>
          <FormControl isRequired>
            <FormLabel>Password</FormLabel>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </FormControl>
          <Button
            type="submit"
            colorScheme="green"
            isLoading={submitting}
            loadingText="Signing in"
          >
            Sign in
          </Button>
          <Text fontSize="sm" textAlign="center">
            Don&apos;t have an account?{" "}
            <Link as={RouterLink} to="/auth/register" color="green.500">
              Sign up
            </Link>
          </Text>
        </VStack>
      </Box>
    </Flex>
  );
}

