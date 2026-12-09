import { Global, Module } from '@nestjs/common';
import { CONFIG, type Config } from '../config.js';
import { CustomerGuard } from './customer.guard.js';
import { TOKEN_VERIFIER, tokenVerifierFor } from './token-verifier.js';

@Global()
@Module({
  providers: [
    { provide: TOKEN_VERIFIER, inject: [CONFIG], useFactory: (c: Config) => tokenVerifierFor(c) },
    CustomerGuard,
  ],
  exports: [TOKEN_VERIFIER, CustomerGuard],
})
export class AuthModule {}
