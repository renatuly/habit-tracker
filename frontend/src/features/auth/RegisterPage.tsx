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
import { Link as RouterLink } from "react-router-dom";
import { useAuth } from "./AuthContext";

export function RegisterPage() {
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await register({
        email,
        username,
        full_name: fullName || undefined,
        password,
      });
    } catch (err) {
      setError("Unable to register. Email or username may be taken.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Flex minH="100vh" align="center" justify="center" bg="gray.50" px={4}>
      <Box bg="white" p={8} rounded="lg" shadow="md" w="100%" maxW="400px">
        <VStack as="form" spacing={4} align="stretch" onSubmit={handleSubmit}>
          <Heading size="md" textAlign="center" mb={2}>
            Create your account
          </Heading>
          {error && (
            <Text color="red.500" fontSize="sm">
              {error}
            </Text>
          )}
          <FormControl isRequired>
            <FormLabel>Email</FormLabel>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </FormControl>
          <FormControl isRequired>
            <FormLabel>Username</FormLabel>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="your_username"
            />
          </FormControl>
          <FormControl>
            <FormLabel>Full name</FormLabel>
            <Input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
            />
          </FormControl>
          <FormControl isRequired>
            <FormLabel>Password</FormLabel>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
          </FormControl>
          <Button
            type="submit"
            colorScheme="green"
            isLoading={submitting}
            loadingText="Signing up"
          >
            Sign up
          </Button>
          <Text fontSize="sm" textAlign="center">
            Already have an account?{" "}
            <Link as={RouterLink} to="/auth/login" color="green.500">
              Sign in
            </Link>
          </Text>
        </VStack>
      </Box>
    </Flex>
  );
}

