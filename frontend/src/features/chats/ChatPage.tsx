import { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import {
  Avatar,
  AvatarBadge,
  Badge,
  Box,
  Divider,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  Spinner,
  Text,
  VStack,
  useToast,
} from "@chakra-ui/react";
import {
  FaPaperPlane,
  FaPaperclip,
  FaRegSmile,
  FaSearch,
  FaCheck,
  FaCheckDouble,
} from "react-icons/fa";
import { useAuth } from "../auth/AuthContext";
import { friendshipService } from "../friends/FriendshipService";

const API_BASE_URL = "http://localhost:8000";
const WS_BASE_URL = "ws://localhost:8000";

type Conversation = {
  id: number;
  other_user_id?: number;
  other_username?: string;
  unread_count?: number;
};

type ChatMessage = {
  id: number;
  conversation_id: number;
  sender_id: number;
  content: string;
  is_read?: boolean;
  created_at?: string;
};

type SocketEvent =
  | ChatMessage
  | { type: "typing"; conversation_id: number; user_id: number }
  | { type: "presence"; user_id: number; online: boolean }
  | { type: "read_receipt"; conversation_id: number; message_ids: number[]; reader_id: number }
  | { error: string };

export function ChatPage() {
  const location = useLocation();
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [chats, setChats] = useState<Conversation[]>([]);
  const [selectedChat, setSelectedChat] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageText, setMessageText] = useState("");
  const [search, setSearch] = useState("");
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isFetchingOlder, setIsFetchingOlder] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [onlineUsers, setOnlineUsers] = useState<Set<number>>(new Set());
  const [typingByConversation, setTypingByConversation] = useState<Record<number, boolean>>({});
  const [unreadCounts, setUnreadCounts] = useState<Record<number, number>>({});

  const token = localStorage.getItem("habit_tracker_token");
  const currentUserId = currentUser?.id;

  const socket = useRef<WebSocket | null>(null);
  const messageListRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const isLoadingOlderRef = useRef(false);

  const scrollToBottom = (smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
  };

  const fetchChats = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/chat/conversations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch conversations");
      const data = await res.json();
      const nextChats = Array.isArray(data) ? data : [];
      setChats(nextChats);
      const unreadMap: Record<number, number> = {};
      nextChats.forEach((c) => {
        unreadMap[c.id] = c.unread_count ?? 0;
      });
      setUnreadCounts(unreadMap);
    } catch (err) {
      setChats([]);
      console.error("Chat list fetch error:", err);
    }
  };

  useEffect(() => {
    if (token) fetchChats();
  }, [token]);

  useEffect(() => {
    const state = location.state as { targetUserId?: number } | null;
    if (!state?.targetUserId || !token) return;

    const openDirectChat = async () => {
      try {
        const conversation = await friendshipService.startConversation(state.targetUserId!);
        await fetchChats();
        setSelectedChat(conversation);
      } catch (err) {
        console.error("Failed to start conversation:", err);
        toast({ title: "Could not open chat", status: "error", duration: 2000 });
      }
    };

    openDirectChat();
  }, [location.state, token, toast]);

  useEffect(() => {
    if (!selectedChat || !token) return;

    const fetchHistory = async () => {
      setIsLoadingMessages(true);
      try {
        const res = await fetch(`${API_BASE_URL}/chat/conversations/${selectedChat.id}/messages?limit=50`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setMessages(Array.isArray(data) ? data : []);
        setHasMoreMessages(true);
        setUnreadCounts((prev) => ({ ...prev, [selectedChat.id]: 0 }));
        setTimeout(() => scrollToBottom(false), 30);
      } catch (err) {
        toast({ title: "History failed to load", status: "error", duration: 2000 });
      } finally {
        setIsLoadingMessages(false);
      }
    };
    fetchHistory();

    const wsUrl = `${WS_BASE_URL}/chat/ws/${selectedChat.id}?token=${token}`;
    socket.current = new WebSocket(wsUrl);

    socket.current.onopen = () => {
      if (selectedChat.other_user_id) {
        setOnlineUsers((prev) => new Set(prev).add(selectedChat.other_user_id!));
      }
    };

    socket.current.onmessage = (event) => {
      const incoming = JSON.parse(event.data) as SocketEvent;

      if ("error" in incoming) {
        toast({ title: incoming.error, status: "warning", duration: 1500 });
        return;
      }

      if ("type" in incoming && incoming.type === "typing") {
        if (incoming.user_id !== currentUserId) {
          setTypingByConversation((prev) => ({ ...prev, [incoming.conversation_id]: true }));
          window.setTimeout(() => {
            setTypingByConversation((prev) => ({ ...prev, [incoming.conversation_id]: false }));
          }, 1200);
        }
        return;
      }

      if ("type" in incoming && incoming.type === "presence") {
        setOnlineUsers((prev) => {
          const next = new Set(prev);
          if (incoming.online) next.add(incoming.user_id);
          else next.delete(incoming.user_id);
          return next;
        });
        return;
      }

      if ("type" in incoming && incoming.type === "read_receipt") {
        setMessages((prev) =>
          prev.map((m) =>
            incoming.message_ids.includes(m.id) ? { ...m, is_read: true } : m
          )
        );
        return;
      }

      const msg = incoming as ChatMessage;
      setMessages((prev) => [...prev, msg]);
      if (msg.sender_id !== currentUserId) {
        setUnreadCounts((prev) => ({
          ...prev,
          [msg.conversation_id]:
            selectedChat?.id === msg.conversation_id ? 0 : (prev[msg.conversation_id] ?? 0) + 1,
        }));
      }
      setTimeout(() => scrollToBottom(true), 30);
    };

    socket.current.onerror = () => {
      toast({ title: "Realtime connection failed", status: "error", duration: 2000 });
    };

    socket.current.onclose = () => {
      if (selectedChat.other_user_id) {
        setOnlineUsers((prev) => {
          const next = new Set(prev);
          next.delete(selectedChat.other_user_id!);
          return next;
        });
      }
    };

    return () => {
      socket.current?.close();
    };
  }, [selectedChat, token, toast, currentUserId]);

  const handleSendMessage = () => {
    if (!messageText.trim() || !socket.current) return;
    if (socket.current.readyState !== WebSocket.OPEN) {
      toast({ title: "Connection is not ready yet", status: "warning", duration: 1200 });
      return;
    }
    socket.current.send(messageText);
    setMessageText("");
    setTimeout(() => scrollToBottom(true), 10);
  };

  const sendTypingSignal = () => {
    if (!socket.current || socket.current.readyState !== WebSocket.OPEN || !selectedChat) return;

    socket.current.send(
      JSON.stringify({ type: "typing", conversation_id: selectedChat.id })
    );
  };

  const handleInputChange = (value: string) => {
    setMessageText(value);
    sendTypingSignal();

    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = window.setTimeout(() => {
      // TODO(backend): send "stop typing" event when backend supports it
    }, 1000);
  };

  const handleAttachmentClick = () => fileInputRef.current?.click();

  const handleFileSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // TODO(backend): implement file upload endpoint (e.g. POST /chat/conversations/{id}/upload)
    toast({ title: "Upload is not wired yet", status: "info", duration: 1200 });
    event.target.value = "";
  };

  const loadOlderMessages = async () => {
    if (!selectedChat || !token || isLoadingOlderRef.current) return;
    isLoadingOlderRef.current = true;
    setIsFetchingOlder(true);
    try {
      const oldest = messages[0];
      if (!oldest) return;
      const res = await fetch(
        `${API_BASE_URL}/chat/conversations/${selectedChat.id}/messages?limit=30&before_id=${oldest.id}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) return;
      const older = await res.json();
      if (!Array.isArray(older) || older.length === 0) {
        setHasMoreMessages(false);
        return;
      }
      setMessages((prev) => [...older, ...prev]);
    } finally {
      setIsFetchingOlder(false);
      isLoadingOlderRef.current = false;
    }
  };

  const handleMessagesScroll: React.UIEventHandler<HTMLDivElement> = (e) => {
    if (e.currentTarget.scrollTop <= 20 && hasMoreMessages && !isFetchingOlder) {
      loadOlderMessages();
    }
  };

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  const filteredChats = chats.filter((chat) =>
    (chat.other_username ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const selectedTyping = selectedChat ? typingByConversation[selectedChat.id] : false;

  return (
    <Flex h="86vh" bg="white" borderWidth="1px" rounded="2xl" overflow="hidden" shadow="sm">
      <Box
        w={{ base: selectedChat ? "0" : "100%", md: "360px" }}
        display={{ base: selectedChat ? "none" : "block", md: "block" }}
        bg="white"
        borderRightWidth="1px"
      >
        <VStack align="stretch" spacing={0} h="full">
          <Box p={4}>
            <Heading size="md" mb={3}>
              Chats
            </Heading>
            <InputGroup>
              <InputLeftElement pointerEvents="none">
                <FaSearch color="#718096" />
              </InputLeftElement>
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                rounded="full"
                bg="gray.50"
              />
            </InputGroup>
          </Box>
          <Divider />
          <VStack align="stretch" spacing={0} overflowY="auto" flex={1}>
            {filteredChats.map((chat) => (
              <Box
                key={chat.id}
                px={4}
                py={3}
                cursor="pointer"
                bg={selectedChat?.id === chat.id ? "blue.50" : "white"}
                _hover={{ bg: "gray.50" }}
                onClick={() => setSelectedChat(chat)}
              >
                <HStack justify="space-between">
                  <HStack spacing={3}>
                    <Avatar size="sm" name={chat.other_username}>
                      {onlineUsers.has(chat.other_user_id ?? -1) && (
                        <AvatarBadge boxSize="0.9em" bg="green.400" borderColor="white" />
                      )}
                    </Avatar>
                    <VStack align="start" spacing={0}>
                      <Text fontWeight="semibold" noOfLines={1}>
                        {chat.other_username ?? "Unknown"}
                      </Text>
                      <Text fontSize="xs" color="gray.500">
                        {onlineUsers.has(chat.other_user_id ?? -1) ? "online" : "offline"}
                      </Text>
                    </VStack>
                  </HStack>
                  {!!unreadCounts[chat.id] && (
                    <Badge colorScheme="red" borderRadius="full" px={2}>
                      {unreadCounts[chat.id]}
                    </Badge>
                  )}
                </HStack>
              </Box>
            ))}
          </VStack>
        </VStack>
      </Box>

      <Flex
        flex={1}
        direction="column"
        bg="blue.50"
        display={{ base: !selectedChat ? "none" : "flex", md: "flex" }}
      >
        {!selectedChat ? (
          <Flex flex={1} align="center" justify="center">
            <Text color="gray.500">Select a conversation</Text>
          </Flex>
        ) : (
          <>
            <HStack px={4} py={3} bg="white" borderBottomWidth="1px" justify="space-between">
              <HStack spacing={3}>
                <Avatar size="sm" name={selectedChat.other_username}>
                  {onlineUsers.has(selectedChat.other_user_id ?? -1) && (
                    <AvatarBadge boxSize="0.9em" bg="green.400" borderColor="white" />
                  )}
                </Avatar>
                <VStack align="start" spacing={0}>
                  <Text fontWeight="bold">{selectedChat.other_username}</Text>
                  <Text fontSize="xs" color="gray.500">
                    {onlineUsers.has(selectedChat.other_user_id ?? -1) ? "online" : "offline"}
                  </Text>
                </VStack>
              </HStack>
            </HStack>

            <Box
              ref={messageListRef}
              flex={1}
              overflowY="auto"
              px={4}
              py={3}
              onScroll={handleMessagesScroll}
            >
              {isFetchingOlder && (
                <Flex justify="center" mb={3}>
                  <Spinner size="sm" color="blue.500" />
                </Flex>
              )}

              {isLoadingMessages ? (
                <Flex h="100%" align="center" justify="center">
                  <Spinner color="blue.500" />
                </Flex>
              ) : (
                <VStack align="stretch" spacing={2}>
                  {messages.map((msg) => {
                    const isMine = msg.sender_id === currentUserId;
                    return (
                      <Flex key={msg.id} justify={isMine ? "flex-end" : "flex-start"}>
                        <Box
                          maxW="72%"
                          px={3.5}
                          py={2.5}
                          bg={isMine ? "blue.400" : "white"}
                          color={isMine ? "white" : "gray.800"}
                          shadow={isMine ? "none" : "sm"}
                          borderTopLeftRadius="16px"
                          borderTopRightRadius="16px"
                          borderBottomLeftRadius={isMine ? "16px" : "4px"}
                          borderBottomRightRadius={isMine ? "4px" : "16px"}
                        >
                          <Text fontSize="sm" whiteSpace="pre-wrap">
                            {msg.content}
                          </Text>
                          <HStack justify="flex-end" spacing={1} mt={1}>
                            <Text
                              fontSize="10px"
                              color={isMine ? "whiteAlpha.800" : "gray.500"}
                            >
                              {msg.created_at
                                ? new Date(msg.created_at).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })
                                : ""}
                            </Text>
                            {isMine &&
                              (msg.is_read ? (
                                <FaCheckDouble color="#63B3ED" size={10} />
                              ) : (
                                <FaCheck color="#CBD5E0" size={10} />
                              ))}
                          </HStack>
                        </Box>
                      </Flex>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </VStack>
              )}
            </Box>

            <Box px={4} pb={4} pt={2} bg="transparent">
              {selectedTyping && (
                <Text fontSize="xs" color="gray.600" mb={2}>
                  {selectedChat.other_username} is typing...
                </Text>
              )}
              <HStack
                bg="white"
                borderWidth="1px"
                borderColor="gray.200"
                rounded="full"
                px={2}
                py={1.5}
                shadow="sm"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  hidden
                  onChange={handleFileSelected}
                />
                <IconButton
                  aria-label="Attach file"
                  icon={<FaPaperclip />}
                  variant="ghost"
                  isRound
                  onClick={handleAttachmentClick}
                />
                <InputGroup>
                  <Input
                    placeholder="Write a message"
                    value={messageText}
                    onChange={(e) => handleInputChange(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                    border="none"
                    _focusVisible={{ boxShadow: "none" }}
                    bg="transparent"
                  />
                  <InputRightElement>
                    <FaRegSmile color="#718096" />
                  </InputRightElement>
                </InputGroup>
                <IconButton
                  aria-label="Send message"
                  icon={<FaPaperPlane />}
                  colorScheme="blue"
                  isRound
                  onClick={handleSendMessage}
                />
              </HStack>
            </Box>
          </>
        )}
      </Flex>
    </Flex>
  );
}