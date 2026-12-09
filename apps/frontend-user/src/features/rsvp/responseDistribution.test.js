import { describe, expect, it } from 'vitest';
import { responseDistribution } from './responseDistribution';

describe('response ledger composition', () => {
  it('normalizes supported aliases, preserves unknown rows and counts records rather than party size', () => {
    expect(responseDistribution([{status:'ACCEPTED',attendeeCount:8},{responseStatus:'NOT_ATTENDING'},{responseStatus:'MAYBE'},{responseStatus:'PENDING'},{status:'UNSUPPORTED'},{}]))
      .toEqual({ATTENDING:1,DECLINED:1,MAYBE:1,PENDING:1,UNKNOWN:2});
    expect(responseDistribution()).toEqual({ATTENDING:0,DECLINED:0,MAYBE:0,PENDING:0,UNKNOWN:0});
  });
});
