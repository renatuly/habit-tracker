import { Box, Heading, Text } from "@chakra-ui/react";
import { useParams } from "react-router-dom";

export function HabitDetailPage() {
  const { habitId } = useParams();

  return (
    <Box>
      <Heading size="lg" mb={2}>
        Habit detail
      </Heading>
      <Text color="gray.600">Habit ID: {habitId}</Text>
      <Text color="gray.600" mt={2}>
        This will show habit history, completions, and stats.
      </Text>
    </Box>
  );
}

