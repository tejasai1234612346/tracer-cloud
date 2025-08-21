'use client';

import React from 'react';
import {
  Box,
  HStack,
  Button,
  Text,
  useColorModeValue,
  Card,
  CardBody,
  Flex,
  Icon,
} from '@chakra-ui/react';
import { Cloud, Server, DollarSign, Activity, Home } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';

const Navigation: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  
  const bgColor = useColorModeValue('gray.50', 'gray.800');
  const cardBgColor = useColorModeValue('white', 'gray.700');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', path: '/', icon: Home },
    { id: 'instances', label: 'Instances', path: '/instances', icon: Server },
    { id: 'costs', label: 'Costs', path: '/costs', icon: DollarSign },
    { id: 'timeline', label: 'Timeline', path: '/timeline', icon: Activity },
  ];

  const isActive = (path: string) => pathname === path;

  return (
    <Box bg={bgColor} py={4}>
      <Box maxW="7xl" mx="auto" px={6}>
        <Card bg={cardBgColor} border="1px solid" borderColor={borderColor} shadow="sm">
          <CardBody py={3}>
            <Flex justify="space-between" align="center">
              {/* Logo */}
              <HStack spacing={3}>
                <Box p={2} bg="#280883" borderRadius="lg" shadow="md">
                  <Cloud size={20} color="white" />
                </Box>
                <Box>
                  <Text fontSize="xl" fontWeight="bold" color="gray.800">
                    CloudCost Monitor
                  </Text>
                  <Text fontSize="sm" color="gray.500">
                    Cloud Observability Platform
                  </Text>
                </Box>
              </HStack>

              {/* Navigation Links */}
              <HStack spacing={2}>
                {navItems.map((item) => {
                  const IconComponent = item.icon;
                  return (
                    <Button
                      key={item.id}
                      variant="ghost"
                      bg={isActive(item.path) ? "#280883" : "transparent"}
                      color={isActive(item.path) ? "white" : "gray.600"}
                      _hover={{
                        bg: isActive(item.path) ? "#200666" : "gray.100"
                      }}
                      onClick={() => router.push(item.path)}
                      px={4}
                      py={2}
                      size="sm"
                      borderRadius="md"
                      leftIcon={<Icon as={IconComponent} size={16} />}
                    >
                      {item.label}
                    </Button>
                  );
                })}
              </HStack>
            </Flex>
          </CardBody>
        </Card>
      </Box>
    </Box>
  );
};

export default Navigation; 