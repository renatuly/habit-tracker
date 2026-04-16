import { useParams, useNavigate } from "react-router-dom";
import { 
  Box, VStack, Heading, Avatar, Text, Button, useToast, Center, 
  Spinner, Badge, Stack, Divider, IconButton, AvatarBadge, Textarea, HStack
} from "@chakra-ui/react";
import { EditIcon, CheckIcon, CloseIcon } from "@chakra-ui/icons";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "../auth/AuthContext";
import { userService, UserProfile } from "../users/userService";
import { friendshipService } from "../friends/FriendshipService";
import { apiClient } from "../../lib/apiClient";

export function ProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const { user: currentUser, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profileData, setProfileData] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [tempBio, setTempBio] = useState("");

  // 1. Fetch Profile Data
  useEffect(() => {
    const fetchProfile = async () => {
      // Don't fetch until we know who the current user is
      if (authLoading) return;

      setIsLoading(true);
      try {
        const targetId = userId ? parseInt(userId) : currentUser?.id;
        
        if (!targetId) {
          // If no ID in URL and not logged in, boot to login
          if (!authLoading && !currentUser) navigate("/login");
          return;
        }

        const data = await userService.getProfile(targetId);
        setProfileData(data);
        setTempBio(data.user.bio || ""); 
      } catch (error: any) {
        toast({ title: "Profile Error", description: "Could not load user", status: "error" });
        navigate("/app/dashboard");
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [userId, currentUser?.id, authLoading, navigate, toast]);

  // 2. Handle Bio Update
  const handleSaveBio = async () => {
    try {
      await userService.updateProfile({ bio: tempBio });
      setProfileData(prev => prev ? {
        ...prev,
        user: { ...prev.user, bio: tempBio }
      } : null);
      setIsEditingBio(false);
      toast({ title: "Bio updated!", status: "success" });
    } catch (err) {
      toast({ title: "Update failed", status: "error" });
    }
  };

  // 3. Handle Avatar Upload
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    setIsUploading(true);
    try {
      const response = await apiClient.post("/users/me/upload-avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      // Add a timestamp to the URL to bypass browser cache
      const newUrl = `${response.data.profile_picture}?t=${new Date().getTime()}`;

      setProfileData(prev => prev ? {
        ...prev,
        user: { ...prev.user, profile_picture: newUrl }
      } : null);
      
      toast({ title: "Photo updated!", status: "success" });
    } catch (err) {
      toast({ title: "Upload failed", status: "error" });
    } finally {
      setIsUploading(false);
    }
  };

  if (isLoading || authLoading) {
    return (
      <Center h="60vh">
        <Spinner size="xl" thickness="4px" color="green.500" />
      </Center>
    );
  }

  if (!profileData) return null;

  const { user, friendship_status, is_own_profile } = profileData;

  return (
    <Box p={8} maxW="container.sm" mx="auto">
      <VStack spacing={6} p={10} bg="white" shadow="2xl" borderRadius="3xl">
        
        {/* AVATAR */}
        <Box position="relative">
          <Avatar 
            size="2xl" 
            name={user.username} 
            src={user.profile_picture || ""}
          >
            {is_own_profile && (
              <AvatarBadge 
                as={IconButton}
                size="sm"
                rounded="full"
                aria-label="Edit photo"
                icon={<EditIcon />}
                colorScheme="green"
                onClick={() => fileInputRef.current?.click()}
                isLoading={isUploading}
              />
            )}
          </Avatar>
          <input type="file" ref={fileInputRef} hidden accept="image/*" onChange={handleFileUpload} />
        </Box>
        
        <VStack spacing={1}>
          <Heading size="xl">{user.full_name || user.username}</Heading>
          <Text color="gray.500">@{user.username}</Text>
          {friendship_status === "accepted" && (
            <Badge colorScheme="green" variant="subtle" px={3}>Friend</Badge>
          )}
        </VStack>

        <Divider />

        {/* BIO SECTION */}
        <Box w="full" textAlign="center">
          {isEditingBio ? (
            <VStack spacing={3}>
              <Textarea 
                value={tempBio} 
                onChange={(e) => setTempBio(e.target.value)}
                placeholder="What's on your mind?"
                size="sm"
                autoFocus
              />
              <HStack justify="end" w="full">
                <Button size="sm" variant="ghost" onClick={() => setIsEditingBio(false)}>Cancel</Button>
                <Button size="sm" colorScheme="green" onClick={handleSaveBio}>Save</Button>
              </HStack>
            </VStack>
          ) : (
            <VStack>
              <Text color="gray.600">
                {user.bio || (is_own_profile ? "You haven't added a bio yet." : "No bio provided.")}
              </Text>
              {is_own_profile && (
                <Button size="xs" variant="link" colorScheme="blue" onClick={() => setIsEditingBio(true)}>
                  Edit Bio
                </Button>
              )}
            </VStack>
          )}
        </Box>

        <Divider />

        {/* FRIENDSHIP ACTIONS */}
        {!is_own_profile && (
          <Stack direction="row" spacing={4} w="full">
            {friendship_status === "accepted" ? (
              <Button colorScheme="red" variant="outline" w="full">Remove From Friends</Button>
            ) : friendship_status === "pending" ? (
              <Button isDisabled w="full" colorScheme="orange">Pending</Button>
            ) : (
              <Button colorScheme="blue" w="full" onClick={() => friendshipService.sendRequest(user.id)}>
                Add Friend
              </Button>
            )}
            <Button
              variant="ghost"
              w="full"
              onClick={() =>
                navigate("/app/chats", {
                  state: { targetUserId: user.id, targetUsername: user.username },
                })
              }
            >
              Message
            </Button>
          </Stack>
        )}
      </VStack>
    </Box>
  );
}