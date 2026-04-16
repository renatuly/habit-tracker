import { Box, Heading, Text } from "@chakra-ui/react";

export function HabitsListPage() {
  return (
    <Box>
      <Heading size="lg" mb={2}>
        Habits
      </Heading>
      <Text color="gray.600">
        This will list all your habits with options to create and edit.
      </Text>
    </Box>
  );
}

