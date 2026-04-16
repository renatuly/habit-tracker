import {
    Modal, ModalOverlay, ModalContent, ModalHeader, ModalFooter,
    ModalBody, ModalCloseButton, Button, FormControl, FormLabel,
    Input, Textarea, Switch, VStack, useToast
  } from "@chakra-ui/react";
  import { useState } from "react";
  import { groupService } from "./GroupService";
  
  interface Props {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
  }
  
  export function CreateGroupModal({ isOpen, onClose, onSuccess }: Props) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [isPrivate, setIsPrivate] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const toast = useToast();
  
    const handleSubmit = async () => {
      if (!name) return;
      setIsLoading(true);
      try {
        await groupService.createGroup({ name, description, is_private: isPrivate });
        toast({ title: "Squad Created!", status: "success" });
        onSuccess();
        onClose();
        // Reset form
        setName("");
        setDescription("");
      } catch (error) {
        toast({ title: "Error", description: "Could not create group", status: "error" });
      } finally {
        setIsLoading(false);
      }
    };
  
    return (
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Create a New Squad</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4}>
              <FormControl isRequired>
                <FormLabel>Squad Name</FormLabel>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. 5AM Club" />
              </FormControl>
              <FormControl>
                <FormLabel>Description</FormLabel>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this group about?" />
              </FormControl>
              <FormControl display="flex" alignItems="center">
                <FormLabel mb="0">Private Group?</FormLabel>
                <Switch isChecked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
              </FormControl>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onClose}>Cancel</Button>
            <Button colorScheme="green" isLoading={isLoading} onClick={handleSubmit}>Create</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    );
  }