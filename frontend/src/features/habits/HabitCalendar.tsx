import { useEffect, useState } from "react";
import { 
  Box, Grid, Text, Spinner, Center, Button, HStack, 
  IconButton, Tooltip, Heading, VStack 
} from "@chakra-ui/react";
import { ChevronLeftIcon, ChevronRightIcon } from "@chakra-ui/icons";
import { habitService, HabitLog } from "./HabitService";

interface HabitCalendarProps {
  habitId: number;
}

export function HabitCalendar({ habitId }: HabitCalendarProps) {
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(new Date());

  const month = currentDate.getMonth() + 1;
  const year = currentDate.getFullYear();

  useEffect(() => {
    const fetchHistory = async () => {
      setIsLoading(true);
      try {
        const data = await habitService.getHabitHistory(habitId, month, year);
        setLogs(data);
      } catch (error) {
        console.error("Failed to fetch history", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchHistory();
  }, [habitId, month, year]);

  const daysInMonth = new Date(year, month, 0).getDate();
  const monthName = currentDate.toLocaleString('default', { month: 'long' });

  const changeMonth = (offset: number) => {
    const newDate = new Date(year, month - 1 + offset, 1);
    setCurrentDate(newDate);
  };

  if (isLoading) return <Center p={10}><Spinner color="green.500" /></Center>;

  return (
    <VStack spacing={4} align="stretch">
      <HStack justify="space-between">
        <Heading size="md">{monthName} {year}</Heading>
        <HStack>
          <IconButton 
            aria-label="Prev month" 
            icon={<ChevronLeftIcon />} 
            onClick={() => changeMonth(-1)} 
            size="sm"
          />
          <IconButton 
            aria-label="Next month" 
            icon={<ChevronRightIcon />} 
            onClick={() => changeMonth(1)} 
            size="sm"
          />
        </HStack>
      </HStack>

      <Grid templateColumns="repeat(7, 1fr)" gap={3}>
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const log = logs.find(l => l.date === dateStr);

          // Logic: Green if done, Red if failed, White if nothing
          let bgColor = "gray.100";
          if (log?.status === "done") bgColor = "green.400";
          if (log?.status === "failed") bgColor = "red.400";

          return (
            <Tooltip key={day} label={log?.notes || `Day ${day}`}>
              <Box
                h="40px"
                display="flex"
                alignItems="center"
                justifyContent="center"
                borderRadius="full"
                bg={bgColor}
                color={log ? "white" : "gray.600"}
                fontSize="xs"
                fontWeight="bold"
                cursor="default"
                transition="all 0.2s"
                _hover={{ transform: "scale(1.1)" }}
              >
                {day}
              </Box>
            </Tooltip>
          );
        })}
      </Grid>

      <HStack fontSize="xs" color="gray.500" justify="center" spacing={4} mt={2}>
        <HStack><Box w={3} h={3} bg="green.400" rounded="full" /> <Text>Done</Text></HStack>
        <HStack><Box w={3} h={3} bg="red.400" rounded="full" /> <Text>Failed</Text></HStack>
        <HStack><Box w={3} h={3} bg="gray.100" rounded="full" /> <Text>No Data</Text></HStack>
      </HStack>
    </VStack>
  );
}