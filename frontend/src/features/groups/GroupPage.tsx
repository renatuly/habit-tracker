import { useState, useEffect, useCallback } from "react";
import { 
  Box, Heading, SimpleGrid, Button, Text, VStack, HStack, 
  Badge, useDisclosure, Input, useToast, Center, Spinner,
  Modal, ModalOverlay, ModalContent, ModalHeader, ModalBody, ModalCloseButton,
  Tabs, TabList, TabPanels, Tab, TabPanel, Avatar, Divider
} from "@chakra-ui/react";
import { groupService, Group, GroupMember } from "./GroupService";
import { CreateGroupModal } from "./CreateGroupModal";
import { GroupDetailModal } from "./GroupDetailModal";

export function GroupPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [isMemberLoading, setIsMemberLoading] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  
  const toast = useToast();
  const { isOpen: isCreateOpen, onOpen: onCreateOpen, onClose: onCreateClose } = useDisclosure();
  const { isOpen: isDetailOpen, onOpen: onDetailOpen, onClose: onDetailClose } = useDisclosure();

  // 1. Fetch the list of squads the user is in
  const fetchGroups = useCallback(async () => {
    try {
      const data = await groupService.getMyGroups();
      setGroups(data || []);
    } catch (error) {
      toast({ 
        title: "Connection Error", 
        description: "Could not load your squads.", 
        status: "error" 
      });
    } finally {
      setIsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  // 2. Handle joining a new squad via code
  const handleJoin = async () => {
    if (!joinCode.trim()) {
      toast({ title: "Please enter a join code", status: "warning" });
      return;
    }

    setIsJoining(true);
    try {
      await groupService.joinByCode(joinCode.trim());
      toast({ 
        title: "Welcome to the Squad!", 
        description: "You have successfully joined.", 
        status: "success" 
      });
      setJoinCode("");
      await fetchGroups(); // Refresh list to show new group card
    } catch (error: any) {
      toast({ 
        title: "Join Failed", 
        description: error.response?.data?.detail || "Invalid code", 
        status: "error" 
      });
    } finally {
      setIsJoining(false);
    }
  };

  // 3. Open the "Command Center" for a specific squad
  const handleViewDetails = async (group: Group) => {
    setSelectedGroup(group);
    onDetailOpen();
    setIsMemberLoading(true);
    try {
      const membersData = await groupService.getGroupMembers(group.id);
      setMembers(membersData || []);
    } catch (error) {
      console.error("Failed to load members", error);
    } finally {
      setIsMemberLoading(false);
    }
  };

  if (isLoading) {
    return (
      <Center py={20}>
        <VStack spacing={4}>
          <Spinner size="xl" color="green.500" thickness="4px" />
          <Text color="gray.500">Syncing with your squads...</Text>
        </VStack>
      </Center>
    );
  }

  return (
    <Box p={6}>
      <VStack align="stretch" spacing={8}>
        {/* Header & Controls */}
        <HStack justify="space-between" wrap="wrap" spacing={4}>
          <Box>
            <Heading size="lg">Squad Hub</Heading>
            <Text color="gray.500">Strength in numbers. Track together.</Text>
          </Box>
          <HStack spacing={3}>
            <Input 
              placeholder="Enter Code" 
              value={joinCode} 
              onChange={(e) => setJoinCode(e.target.value)} 
              maxW="140px" 
              bg="white"
            />
            <Button 
              colorScheme="blue" 
              onClick={handleJoin} 
              isLoading={isJoining}
              loadingText="Joining"
            >
              Join
            </Button>
            <Button colorScheme="green" onClick={onCreateOpen}>
              Create Squad
            </Button>
          </HStack>
        </HStack>

        {/* Squad Grid */}
        {groups.length === 0 ? (
          <Center py={20} flexDirection="column" border="2px dashed" borderColor="gray.200" rounded="xl" bg="gray.50">
            <Text color="gray.500" mb={4}>You aren't a member of any squads yet.</Text>
            <Button variant="outline" colorScheme="green" onClick={onCreateOpen}>Start a new Squad</Button>
          </Center>
        ) : (
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6}>
            {groups.map((group) => (
              <SquadCard key={group.id} group={group} onClick={() => handleViewDetails(group)} />
            ))}
          </SimpleGrid>
        )}
      </VStack>

      {/* --- CREATE MODAL --- */}
      <CreateGroupModal isOpen={isCreateOpen} onClose={onCreateClose} onSuccess={fetchGroups} />

      {/* --- SQUAD COMMAND CENTER MODAL --- */}
      <Modal isOpen={isDetailOpen} onClose={onDetailClose} size="xl">
        <ModalOverlay backdropFilter="blur(4px)" />
        <ModalContent>
          <ModalHeader borderBottomWidth="1px">{selectedGroup?.name}</ModalHeader>
          <ModalCloseButton />
          <ModalBody pb={6} pt={4}>
            <Tabs colorScheme="green" variant="soft-rounded">
              <TabList mb={4}>
                <Tab>Ranking</Tab>
                <Tab>Members</Tab>
                <Tab>Info</Tab>
              </TabList>
              
              <TabPanels>
                {/* Ranking / Leaderboard */}
                <TabPanel px={0}>
                  {selectedGroup && <GroupDetailModal groupId={selectedGroup.id} />}
                </TabPanel>

                {/* Member List */}
                <TabPanel px={0}>
                  {isMemberLoading ? (
                    <Center p={10}><Spinner color="green.500" /></Center>
                  ) : (
                    <VStack align="stretch" spacing={3}>
                      {members.map(m => (
                        <HStack key={m.user_id} justify="space-between" p={3} bg="gray.50" rounded="lg">
                          <HStack>
                            <Avatar size="sm" name={m.username} bg="green.500" color="white" />
                            <Text fontWeight="bold">{m.username}</Text>
                          </HStack>
                          {m.is_admin && <Badge colorScheme="orange" variant="solid">Admin</Badge>}
                        </HStack>
                      ))}
                    </VStack>
                  )}
                </TabPanel>

                {/* Info & Metadata */}
                <TabPanel px={0}>
                  <VStack align="start" spacing={5}>
                    <Box>
                      <Text fontWeight="bold" fontSize="xs" color="gray.400" mb={1} textTransform="uppercase">Description</Text>
                      <Text color="gray.700" lineHeight="tall">{selectedGroup?.description || "No description provided."}</Text>
                    </Box>
                    <Divider />
                    <Box w="full" p={4} bg="blue.50" rounded="lg" border="1px solid" borderColor="blue.100">
                      <Text fontWeight="bold" fontSize="xs" color="blue.600" mb={1}>SHAREABLE JOIN CODE</Text>
                      <HStack justify="space-between">
                        <Text fontSize="2xl" fontWeight="black" letterSpacing="widest" color="blue.800">
                          {selectedGroup?.join_code}
                        </Text>
                        <Button size="xs" colorScheme="blue" variant="ghost" onClick={() => {
                          navigator.clipboard.writeText(selectedGroup?.join_code || "");
                          toast({ title: "Copied!", status: "success", duration: 1000 });
                        }}>Copy</Button>
                      </HStack>
                    </Box>
                  </VStack>
                </TabPanel>
              </TabPanels>
            </Tabs>
          </ModalBody>
        </ModalContent>
      </Modal>
    </Box>
  );
}

// Internal Helper: The Squad Card UI
function SquadCard({ group, onClick }: { group: Group, onClick: () => void }) {
  return (
    <Box 
      p={5} 
      shadow="sm" 
      borderWidth="1px" 
      rounded="xl" 
      bg="white" 
      cursor="pointer" 
      onClick={onClick}
      _hover={{ shadow: "xl", transform: "translateY(-2px)", borderColor: "green.300" }} 
      transition="all 0.2s"
    >
      <HStack justify="space-between" mb={2}>
        <Heading size="md" noOfLines={1} color="gray.700">{group.name}</Heading>
        <Badge colorScheme="purple" borderRadius="full" px={2} variant="subtle">
          {group.member_count} Members
        </Badge>
      </HStack>
      <Text fontSize="sm" color="gray.500" noOfLines={2} mb={4} h="40px">
        {group.description || "Track habits together and stay accountable!"}
      </Text>
      <Button 
        size="sm" 
        variant="ghost" 
        colorScheme="green" 
        w="full" 
        borderWidth="1px" 
        borderColor="green.50"
        bg="green.50"
        _hover={{ bg: "green.100" }}
      >
        View Dashboard
      </Button>
    </Box>
  );
}