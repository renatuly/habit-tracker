import {
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalFooter,
    ModalBody,
    ModalCloseButton,
    Button,
    FormControl,
    FormLabel,
    Input,
    Select,
    VStack,
    NumberInput,
    NumberInputField,
    useToast
  } from "@chakra-ui/react";
  import { useState } from "react";
  import { habitService } from "./HabitService";
  
  interface AddHabitModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
  }
  
  export function AddHabitModal({ isOpen, onClose, onSuccess }: AddHabitModalProps) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [frequency, setFrequency] = useState("daily");
    const [targetDays, setTargetDays] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const toast = useToast();
  
    const handleSubmit = async () => {
      if (!name) return;
      setIsLoading(true);
      try {
        // Matches HabitCreate schema
        await habitService.createHabit({ 
          name, 
          description, 
          frequency,
          target_days: targetDays 
        });
        
        toast({ title: "Habit created!", status: "success", duration: 2000 });
        onSuccess(); 
        onClose();   
        setName(""); 
        setDescription("");
      } catch (error) {
        toast({ title: "Error", description: "Could not create habit", status: "error" });
      } finally {
        setIsLoading(false);
      }
    };
  
    return (
      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Create New Habit</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4}>
              <FormControl isRequired>
                <FormLabel>Habit Name</FormLabel>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Drink Water" />
              </FormControl>
              
              <FormControl>
                <FormLabel>Description</FormLabel>
                <Input value={description} onChange={(e) => setDescription(e.target.value)} />
              </FormControl>
  
              <FormControl>
                <FormLabel>Frequency</FormLabel>
                <Select value={frequency} onChange={(e) => setFrequency(e.target.value)}>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </Select>
              </FormControl>
  
              <FormControl>
                <FormLabel>Target Days (per period)</FormLabel>
                <NumberInput min={1} max={31} value={targetDays} onChange={(_, val) => setTargetDays(val)}>
                  <NumberInputField />
                </NumberInput>
              </FormControl>
            </VStack>
          </ModalBody>
  
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onClose}>Cancel</Button>
            <Button colorScheme="green" isLoading={isLoading} onClick={handleSubmit}>Save Habit</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    );
  }