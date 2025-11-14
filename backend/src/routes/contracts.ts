import { Router, Request, Response, NextFunction } from 'express';
import { KeynuaService } from '../services/keynuaService';
import { ContractValidator } from '../utils/validators';
import { CreateContractPayload, ApiResponse, KeynuaContract } from '../types';
import { logger } from '../utils/logger';

const router = Router();

// Lazy initialization to ensure environment variables are loaded first
let keynuaService: KeynuaService | null = null;

function getKeynuaService(): KeynuaService {
  if (!keynuaService) {
    keynuaService = new KeynuaService();
  }
  return keynuaService;
}

/**
 * POST /api/contracts
 * Create a new contract in Keynua
 */
router.post('/contracts', async (req: Request, res: Response, next: NextFunction) => {
  try {
    logger.info('Received contract creation request', {
      ip: req.ip,
      userAgent: req.get('user-agent')
    });

    const payload: CreateContractPayload = {
      title: req.body.title,
      description: req.body.description,
      reference: req.body.reference,
      documents: req.body.documents,
      templateId: req.body.templateId || 'keynua-peru-default',
      expirationInHours: req.body.expirationInHours !== undefined ? req.body.expirationInHours : 720,
      users: req.body.users,
      flags: req.body.flags || {
        chosenNotificationOptions: ['email']
      }
    };

    // Validate payload
    const validationErrors = ContractValidator.validateContract(payload);

    if (ContractValidator.hasErrors(validationErrors)) {
      logger.warn('Validation failed', { errors: validationErrors });

      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: validationErrors
      } as ApiResponse<never>);
    }

    // Create contract via Keynua service
    const contract = await getKeynuaService().createContract(payload);

    logger.info('Contract creation successful', {
      contractId: contract.id,
      title: contract.title
    });

    res.status(201).json({
      success: true,
      contract: contract
    });

  } catch (error: any) {
    logger.error('Contract creation failed', error);

    res.status(error.status || 500).json({
      success: false,
      error: error.message || 'Failed to create contract',
      details: error.details
    } as ApiResponse<never>);
  }
});

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/health', async (req: Request, res: Response) => {
  const isHealthy = await getKeynuaService().healthCheck();

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    service: 'Keynua Backend API',
    status: isHealthy ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString()
  });
});

export default router;
