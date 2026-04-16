import { 
    VStack, HStack, Text, Box, Badge, Divider, 
    Tabs, TabList, TabPanels, Tab, TabPanel,
    Avatar, Stat, StatLabel, StatNumber, Spinner, Center
  } from "@chakra-ui/react";
  import { useEffect, useState } from "react";
  import { groupService, LeaderboardEntry, ActivityFeedItem } from "./GroupService";
  
  interface Props {
    groupId: number;
  }
  
  export function GroupDetailModal({ groupId }: Props) {
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [feed, setFeed] = useState<ActivityFeedItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
  
    useEffect(() => {
      const loadData = async () => {
        setIsLoading(true);
        try {
          const [lbData, feedData] = await Promise.all([
            groupService.getLeaderboard(groupId),
            groupService.getFeed(groupId)
          ]);
          setLeaderboard(lbData);
          setFeed(feedData);
        } catch (err) {
          console.error("Failed to load group data", err);
        } finally {
          setIsLoading(false);
        }
      };
      loadData();
    }, [groupId]);
  
    if (isLoading) return <Center p={10}><Spinner color="blue.500" /></Center>;
  
    return (
      <Tabs isFitted variant="enclosed" colorScheme="blue">
        <TabList mb="1em">
          <Tab fontWeight="bold">Leaderboard</Tab>
          <Tab fontWeight="bold">Activity Feed</Tab>
        </TabList>
  
        <TabPanels>
          {/* --- LEADERBOARD PANEL --- */}
          <TabPanel>
            <VStack align="stretch" spacing={4}>
              {leaderboard.length === 0 && <Text textAlign="center">No activity this week yet. Be the first!</Text>}
              {leaderboard.map((entry, index) => (
                <HStack 
                  key={entry.username} 
                  p={4} 
                  bg={index === 0 ? "yellow.50" : "gray.50"} 
                  borderRadius="lg" 
                  borderWidth={index === 0 ? "2px" : "1px"}
                  borderColor={index === 0 ? "yellow.400" : "gray.200"}
                >
                  <Text fontWeight="bold" w="30px">{index + 1}.</Text>
                  <Avatar size="sm" name={entry.username} />
                  <VStack align="start" flex={1} spacing={0}>
                    <Text fontWeight="bold">{entry.username}</Text>
                    {index === 0 && <Badge colorScheme="yellow">Weekly Champ</Badge>}
                  </VStack>
                  <Stat textAlign="right">
                    <StatLabel fontSize="xs">Done Today</StatLabel>
                    <StatNumber fontSize="md" color="blue.600">{entry.score}</StatNumber>
                  </Stat>
                </HStack>
              ))}
            </VStack>
          </TabPanel>
  
          {/* --- ACTIVITY FEED PANEL --- */}
          <TabPanel>
            <VStack align="stretch" spacing={3}>
              {feed.map((item, index) => (
                <Box key={index} p={3} borderLeft="4px solid" borderColor="green.400" bg="white" shadow="sm" rounded="sm">
                  <HStack justify="space-between">
                    <HStack>
                      <Text fontSize="sm">
                        <Text as="span" fontWeight="bold">{item.username}</Text> completed 
                        <Text as="span" fontWeight="bold" color="blue.600"> {item.habit_name}</Text>
                      </Text>
                    </HStack>
                    <Text fontSize="xs" color="gray.400">
                      {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </HStack>
                </Box>
              ))}
            </VStack>
          </TabPanel>
        </TabPanels>
      </Tabs>
    );
  }