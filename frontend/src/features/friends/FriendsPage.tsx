import { 
  Box, Heading, Input, Button, VStack, HStack, Text, 
  Tabs, TabList, TabPanels, Tab, TabPanel, Avatar, useToast, Badge, Divider, Flex
} from "@chakra-ui/react";
import { useState, useEffect, useCallback } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom"; 
import { FaCommentDots } from "react-icons/fa";
import { friendshipService, Friendship } from "./FriendshipService";
import { User } from "../auth/AuthContext";

export function FriendsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [friends, setFriends] = useState<User[]>([]);
  const [requests, setRequests] = useState<Friendship[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  const toast = useToast();
  const navigate = useNavigate();

  const loadData = useCallback(async () => {
    try {
      const [friendsData, requestsData] = await Promise.all([
        friendshipService.getFriends(),
        friendshipService.getIncomingRequests()
      ]);
      setFriends(friendsData);
      setRequests(requestsData);
    } catch (error) {
      console.error("Data fetch error:", error);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ACTION HANDLER
  const onMessageClick = async (e: React.MouseEvent, friendId: number) => {
    // Prevent the click from bubbling up to the RouterLink
    e.preventDefault();
    e.stopPropagation();
    
    console.log("DEBUG: Attempting to start chat with user ID:", friendId);
    
    try {
      await friendshipService.startConversation(friendId);
      console.log("DEBUG: Success, redirecting to chats...");
      navigate("/app/chats");
    } catch (err: any) {
      console.error("DEBUG: Chat initiation failed", err);
      toast({
        title: "Chat Error",
        description: err.response?.data?.detail || "Could not open conversation",
        status: "error",
      });
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const results = await friendshipService.searchUsers(searchQuery);
      setSearchResults(results);
    } catch (err) {
      toast({ title: "Search failed", status: "error" });
    } finally {
      setIsSearching(false);
    }
  };

  const onSendRequest = async (userId: number) => {
    try {
      await friendshipService.sendRequest(userId);
      toast({ title: "Request Sent!", status: "success" });
      setSearchResults([]);
      setSearchQuery("");
    } catch (err: any) {
      toast({ title: "Request already exists", status: "info" });
    }
  };

  const onUpdateStatus = async (id: number, status: "accepted" | "rejected") => {
    try {
      await friendshipService.updateStatus(id, status);
      toast({ title: `Request ${status}`, status: "success" });
      loadData(); 
    } catch (err) {
      toast({ title: "Update failed", status: "error" });
    }
  };

  return (
    <Box p={6} maxW="container.md" mx="auto">
      <VStack spacing={8} align="stretch">
        <Heading size="lg" color="gray.700">Community</Heading>

        {/* SEARCH SECTION */}
        <Box p={5} shadow="md" borderWidth="1px" borderRadius="lg" bg="white">
          <Text mb={3} fontWeight="bold" fontSize="sm" color="gray.600">FIND NEW FRIENDS</Text>
          <HStack>
            <Input 
              placeholder="Search username..." 
              value={searchQuery} 
              onChange={(e) => setSearchQuery(e.target.value)} 
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <Button colorScheme="green" onClick={handleSearch} isLoading={isSearching}>Search</Button>
          </HStack>
          {!!searchQuery.trim() && !isSearching && (
            <VStack align="stretch" spacing={2} mt={4}>
              {searchResults.length === 0 ? (
                <Text fontSize="sm" color="gray.500">No users found.</Text>
              ) : (
                searchResults.map((user) => (
                  <Flex
                    key={user.id}
                    p={3}
                    borderWidth="1px"
                    borderRadius="md"
                    justify="space-between"
                    align="center"
                  >
                    <HStack>
                      <Avatar
                        size="sm"
                        name={user.username}
                        src={user.profile_picture ? user.profile_picture : undefined}
                      />
                      <Box>
                        <Text fontWeight="bold">{user.username}</Text>
                        {user.full_name && (
                          <Text fontSize="xs" color="gray.500">{user.full_name}</Text>
                        )}
                      </Box>
                    </HStack>
                    <Button size="sm" colorScheme="green" onClick={() => onSendRequest(user.id)}>
                      Add friend
                    </Button>
                  </Flex>
                ))
              )}
            </VStack>
          )}
        </Box>

        <Tabs variant="enclosed" colorScheme="green">
          <TabList>
            <Tab fontWeight="bold">My Friends <Badge ml={2}>{friends.length}</Badge></Tab>
            <Tab fontWeight="bold">Requests <Badge ml={2}>{requests.length}</Badge></Tab>
          </TabList>
          
          <TabPanels>
            {/* Friends Tab */}
            <TabPanel px={0} pt={4}>
              <VStack align="stretch" spacing={3}>
                {friends.length === 0 && <Text color="gray.500" textAlign="center">No friends yet.</Text>}
                {friends.map(friend => (
                  <Flex 
                    key={friend.id} 
                    p={4} 
                    shadow="sm" 
                    borderWidth="1px" 
                    rounded="md" 
                    bg="white" 
                    justify="space-between" 
                    align="center"
                    position="relative"
                  >
                    <HStack>
                      <Avatar
                        name={friend.username}
                        src={friend.profile_picture ? friend.profile_picture : undefined}
                      />
                      <Box>
                        <Text 
                          as={RouterLink} 
                          to={`/app/profile/${friend.id}`} 
                          fontWeight="bold" 
                          _hover={{ color: "green.500", textDecoration: "underline" }}
                        >
                          {friend.username}
                        </Text>
                        <Text fontSize="xs" color="gray.400">Online</Text>
                      </Box>
                    </HStack>

                    <Button 
                      leftIcon={<FaCommentDots />} 
                      colorScheme="green" 
                      size="sm"
                      zIndex={10} // Ensure it's on top
                      onClick={(e) => onMessageClick(e, friend.id)}
                    >
                      Message
                    </Button>
                  </Flex>
                ))}
              </VStack>
            </TabPanel>

            {/* Requests Tab */}
            <TabPanel px={0} pt={4}>
              <VStack align="stretch" spacing={3}>
                {requests.map(req => (
                  <HStack key={req.id} p={4} shadow="sm" borderWidth="1px" rounded="md" justify="space-between" bg="white">
                    <HStack>
                      <Avatar size="sm" name={req.user?.username} />
                      <Text fontWeight="bold">{req.user?.username}</Text>
                    </HStack>
                    <HStack>
                      <Button size="xs" colorScheme="green" onClick={() => onUpdateStatus(req.id, "accepted")}>Accept</Button>
                      <Button size="xs" variant="ghost" colorScheme="red" onClick={() => onUpdateStatus(req.id, "rejected")}>Decline</Button>
                    </HStack>
                  </HStack>
                ))}
              </VStack>
            </TabPanel>
          </TabPanels>
        </Tabs>
      </VStack>
    </Box>
  );
}