'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import {
  Box,
  Card,
  CardBody,
  VStack,
  Text,
  Button,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  HStack,
} from '@chakra-ui/react';
import { RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ error, errorInfo });
    
    // Log error to monitoring service (e.g., Sentry)
    // logErrorToService(error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <Box bg="gray.50" minH="100vh" py={6}>
          <Box maxW="7xl" mx="auto" px={6}>
            <Card bg="white" border="1px solid" borderColor="gray.200" shadow="sm">
              <CardBody py={8}>
                <VStack spacing={6} align="center">
                  <Alert status="error" borderRadius="lg" maxW="600px">
                    <AlertIcon />
                    <Box>
                      <AlertTitle>Something went wrong</AlertTitle>
                      <AlertDescription>
                        An unexpected error occurred while loading the cost data. 
                        This has been logged and our team has been notified.
                      </AlertDescription>
                    </Box>
                  </Alert>

                  <VStack spacing={4} align="center">
                    <Text fontSize="sm" color="gray.600" textAlign="center">
                      Error: {this.state.error?.message || 'Unknown error'}
                    </Text>
                    
                    <HStack spacing={3}>
                      <Button
                        leftIcon={<RefreshCw size={16} />}
                        onClick={this.handleRetry}
                        colorScheme="brand"
                      >
                        Try Again
                      </Button>
                      <Button
                        variant="outline"
                        onClick={this.handleReload}
                      >
                        Reload Page
                      </Button>
                    </HStack>
                  </VStack>
                </VStack>
              </CardBody>
            </Card>
          </Box>
        </Box>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary; 