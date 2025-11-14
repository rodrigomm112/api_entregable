import axios, { AxiosInstance, AxiosError } from 'axios';
import { CreateContractPayload, KeynuaContract } from '../types';
import { logger } from '../utils/logger';

export class KeynuaService {
  private client: AxiosInstance;
  private apiKey: string;
  private authToken: string;

  constructor() {
    const apiKey = process.env.KEYNUA_API_KEY;
    const authToken = process.env.KEYNUA_AUTH_TOKEN;
    const apiUrl = process.env.KEYNUA_API_URL || 'https://api.stg.keynua.com';

    if (!apiKey || !authToken) {
      throw new Error('Keynua API credentials not configured');
    }

    this.apiKey = apiKey;
    this.authToken = authToken;

    this.client = axios.create({
      baseURL: apiUrl,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'authorization': this.authToken
      },
      timeout: 30000 // 30 seconds
    });

    logger.info('Keynua service initialized', {
      apiUrl,
      hasApiKey: !!apiKey,
      hasAuthToken: !!authToken
    });
  }

  async createContract(payload: CreateContractPayload): Promise<KeynuaContract> {
    try {
      logger.info('Creating contract', {
        title: payload.title,
        templateId: payload.templateId,
        usersCount: payload.users.length,
        documentsCount: payload.documents.length
      });

      const response = await this.client.put<KeynuaContract>('/contracts/v1', payload);

      logger.info('Contract created successfully', {
        contractId: response.data.id,
        status: response.data.status
      });

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError;

        logger.error('Keynua API error', {
          status: axiosError.response?.status,
          statusText: axiosError.response?.statusText,
          data: axiosError.response?.data,
          message: axiosError.message
        });

        throw {
          status: axiosError.response?.status || 500,
          message: this.getErrorMessage(axiosError),
          details: axiosError.response?.data
        };
      }

      logger.error('Unexpected error creating contract', error);
      throw {
        status: 500,
        message: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private getErrorMessage(error: AxiosError): string {
    const status = error.response?.status;
    const data: any = error.response?.data;

    switch (status) {
      case 400:
        return data?.message || 'Invalid request data';
      case 401:
        return 'Authentication failed. Please check API credentials';
      case 403:
        return 'Access forbidden. You may have reached the contract limit';
      case 404:
        return 'Resource not found';
      case 429:
        return 'Too many requests. Please try again later';
      case 500:
      case 502:
      case 503:
        return 'Keynua service temporarily unavailable. Please try again later';
      default:
        return data?.message || error.message || 'Failed to create contract';
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      // Simple check to verify credentials are set
      return !!this.apiKey && !!this.authToken;
    } catch (error) {
      logger.error('Health check failed', error);
      return false;
    }
  }
}
