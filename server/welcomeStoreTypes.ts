export type WelcomeClaimResult =
  | { state: 'claimed'; claimId: string }
  | { state: 'already-sent' }
  | { state: 'in-flight' };

export interface WelcomeStore {
  hasSent(userId: number): Promise<boolean>;
  claim(userId: number): Promise<WelcomeClaimResult>;
  markSent(userId: number, claimId: string): Promise<boolean>;
  releaseClaim(userId: number, claimId: string): Promise<boolean>;
}
