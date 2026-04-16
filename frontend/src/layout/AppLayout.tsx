import { ReactNode } from "react";
import { Box, Flex, Text, useColorModeValue, Link as ChakraLink } from "@chakra-ui/react";
import { Link, NavLink, Outlet } from "react-router-dom";

const navItems = [
  { to: "/app/dashboard", label: "Dashboard" },
  { to: "/app/habits", label: "Habits" },
  { to: "/app/friends", label: "Friends" },
  { to: "/app/groups", label: "Groups" },
  { to: "/app/chats", label: "Chats" }, 
  { to: "/app/profile", label: "Profile" },
];
// src/layout/AppLayout.tsx

// ... keep your imports and navItems as they are ...

export function AppLayout({ children }: { children?: ReactNode }) {
  const bg = useColorModeValue("white", "gray.800");
  const activeColor = "green.500"; // Changed from brand.500 to green.500 for visibility

  return (
    <Flex direction="column" minH="100vh">
      {/* HEADER SECTION */}
      <Flex
        as="header"
        px={8}
        py={4}
        align="center"
        justify="space-between"
        bg={bg}
        borderBottomWidth="1px"
        position="sticky"
        top={0}
        zIndex={10}
      >
        <Link to="/app/dashboard">
          <Text fontWeight="bold" fontSize="xl" color="green.600">
            Habit Tracker
          </Text>
        </Link>

        {/* DESKTOP NAVIGATION (Hidden on mobile, visible on laptop) */}
        <Flex display={{ base: "none", md: "flex" }} gap={6}>
          {navItems.map((item) => (
            <ChakraLink
              as={NavLink}
              to={item.to}
              key={item.to}
              fontWeight="medium"
              _activeLink={{ color: activeColor, borderBottom: "2px solid" }}
              _hover={{ color: activeColor }}
            >
              {item.label}
            </ChakraLink>
          ))}
        </Flex>
      </Flex>

      {/* MAIN CONTENT AREA */}
      <Flex flex="1" as="main" bg="gray.50">
        <Box flex="1" p={8}>
          {children ?? <Outlet />}
        </Box>
      </Flex>

      {/* MOBILE NAVIGATION (Visible on mobile, hidden on laptop) */}
      <Flex
        as="nav"
        display={{ base: "flex", md: "none" }}
        borderTopWidth="1px"
        bg={bg}
        py={3}
        justify="space-around"
        position="fixed"
        bottom={0}
        w="100%"
      >
        {navItems.map((item) => (
          <ChakraLink
            as={NavLink}
            to={item.to}
            key={item.to}
            _activeLink={{ color: activeColor }}
            fontSize="xs"
            fontWeight="bold"
          >
            {item.label}
          </ChakraLink>
        ))}
      </Flex>
    </Flex>
  );
}
