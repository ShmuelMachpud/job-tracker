import { activity } from '../../activities/testing/builders';
import { person } from '../testing/builders';
import { connectionOf, connectionsByPerson } from './linkedin-connection';

describe('connectionsByPerson', () => {
  it('marks a sent request, and an accepted request as connected in any order', () => {
    const connections = connectionsByPerson([
      activity({ personId: 'sent', type: 'connectionRequestSent' }),
      activity({ personId: 'accepted', type: 'connectionAccepted' }),
      activity({ personId: 'accepted', type: 'connectionRequestSent' }),
      activity({ personId: 'called', type: 'phoneCall' }),
    ]);

    expect(connections.get('sent')).toBe('requested');
    expect(connections.get('accepted')).toBe('connected');
    expect(connections.has('called')).toBe(false);
  });
});

describe('connectionOf', () => {
  const connections = new Map([['r1', 'requested' as const]]);

  it('is "none" for someone with LinkedIn and no connection activity', () => {
    expect(
      connectionOf(person({ id: 'r2', linkedIn: 'https://linkedin.com/in/x' }), connections),
    ).toBe('none');
  });

  it('is null for someone without LinkedIn', () => {
    expect(connectionOf(person({ id: 'r1', linkedIn: null }), connections)).toBeNull();
  });

  it('uses the state from the activities', () => {
    expect(
      connectionOf(person({ id: 'r1', linkedIn: 'https://linkedin.com/in/x' }), connections),
    ).toBe('requested');
  });
});
