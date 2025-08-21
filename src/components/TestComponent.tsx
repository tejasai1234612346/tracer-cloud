'use client';

import React from 'react';
import {
  Box,
  Button,
  Text,
  Card,
  CardBody,
  VStack,
  HStack,
  Badge,
} from '@chakra-ui/react';

const TestComponent: React.FC = () => {
  return (
    <Box p={8} bg="gray.50" minH="100vh">
      <VStack spacing={6} align="stretch">
        <Card>
          <CardBody>
            <VStack spacing={4}>
              <Text fontSize="2xl" fontWeight="bold" color="gray.800">
                Test Component
              </Text>
              <Text color="gray.600">
                This is a test to verify Chakra UI is working properly
              </Text>
              <HStack spacing={4}>
                <Button colorScheme="brand" size="lg">
                  Primary Button
                </Button>
                <Button variant="outline" size="lg">
                  Outline Button
                </Button>
              </HStack>
              <HStack spacing={4}>
                <Badge colorScheme="green">Success</Badge>
                <Badge colorScheme="orange">Warning</Badge>
                <Badge colorScheme="red">Error</Badge>
              </HStack>
            </VStack>
          </CardBody>
        </Card>
      </VStack>
    </Box>
  );
};

export default TestComponent; 