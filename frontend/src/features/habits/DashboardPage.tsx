import { useEffect, useState, useCallback } from "react";
import { 
  Box, Heading, Text, SimpleGrid, Button, VStack, HStack, 
  Badge, useToast, Spinner, Center, useDisclosure,
  Modal, ModalOverlay, ModalContent, ModalHeader, ModalCloseButton, ModalBody
} from "@chakra-ui/react";
import { habitService, Habit } from "./HabitService";
import { AddHabitModal } from "./AddHabitModal";
import { HabitCalendar } from "./HabitCalendar"; // Import your calendar component

export function DashboardPage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // NEW: State for the calendar modal
  const [selectedHabit, setSelectedHabit] = useState<Habit | null>(null);
  const { isOpen: isAddOpen, onOpen: onAddOpen, onClose: onAddClose } = useDisclosure();
  const { isOpen: isCalOpen, onOpen: onCalOpen, onClose: onCalClose } = useDisclosure();

  const toast = useToast();

  const fetchHabits = useCallback(async () => {
    try {
      const data = await habitService.getMyHabits();
      setHabits(data);
    } catch (error) {
      toast({ title: "Error", description: "Failed to load habits", status: "error" });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  // NEW: Opens the calendar modal
  const handleHabitClick = (habit: Habit) => {
    setSelectedHabit(habit);
    onCalOpen();
  };

  const handleMarkDone = async (e: React.MouseEvent, habitId: number) => {
    e.stopPropagation(); // CRITICAL: Prevents the calendar from opening when clicking the button
    try {
      await habitService.completeHabit(habitId);
      toast({ title: "Done for today!", status: "success", duration: 2000 });
    } catch (error) {
      toast({ title: "Note", description: "Already completed for today.", status: "info" });
    }
  };

  if (isLoading) return <Center py={10}><Spinner color="green.500" size="xl" /></Center>;

  return (
    <Box p={4}>
      <VStack align="stretch" spacing={6}>
        <HStack justify="space-between">
          <Box>
            <Heading size="lg">My Dashboard</Heading>
            <Text color="gray.600">Track your progress and stay consistent.</Text>
          </Box>
          <Button colorScheme="green" onClick={onAddOpen}>+ Add Habit</Button>
        </HStack>

        {habits.length === 0 ? (
          <Box p={10} textAlign="center" border="2px dashed" borderColor="gray.200" rounded="lg" bg="gray.50">
            <Text mb={4}>No habits found. Start your journey by adding one!</Text>
            <Button colorScheme="green" variant="outline" onClick={onAddOpen}>+ Create Your First Habit</Button>
          </Box>
        ) : (
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={4}>
            {habits.map((habit) => (
              <Box 
                key={habit.id} 
                p={5} 
                shadow="md" 
                borderWidth="1px" 
                rounded="md" 
                bg="white"
                cursor="pointer" // Make it look clickable
                _hover={{ transform: "translateY(-2px)", shadow: "lg" }} // Visual feedback
                transition="all 0.2s"
                onClick={() => handleHabitClick(habit)} // Open calendar on click
              >
                <HStack justify="space-between" mb={2}>
                  <Heading size="sm">{habit.name}</Heading>
                  <Badge colorScheme="blue">{habit.frequency}</Badge>
                </HStack>
                <Text fontSize="sm" color="gray.600" mb={4} noOfLines={2}>
                  {habit.description}
                </Text>
                <Button 
                  size="sm" 
                  colorScheme="green" 
                  w="100%" 
                  onClick={(e) => handleMarkDone(e, habit.id)}
                >
                  Mark Done
                </Button>
              </Box>
            ))}
          </SimpleGrid>
        )}
      </VStack>

      {/* Modal 1: Add Habit */}
      <AddHabitModal isOpen={isAddOpen} onClose={onAddClose} onSuccess={fetchHabits} />

      {/* Modal 2: Habit Calendar (History) */}
      <Modal isOpen={isCalOpen} onClose={onCalClose} size="xl">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>{selectedHabit?.name} - History</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6}>
            {selectedHabit && <HabitCalendar habitId={selectedHabit.id} />}
          </ModalBody>
        </ModalContent>
      </Modal>
    </Box>
  );
}