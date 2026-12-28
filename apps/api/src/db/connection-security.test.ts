import { describe, expect, it } from 'vitest';
import { connectionSecurity } from './connection-security';

describe('connectionSecurity', () => {
  it.each(['localhost', '127.0.0.1', '[::1]'])('allows key retrieval on loopback (%s)', (host) => {
    expect(connectionSecurity(`mysql://u:p@${host}:3307/db`)).toEqual({
      allowPublicKeyRetrieval: true,
    });
  });

  it.each([
    'mysql',
    'db.example.com',
    '10.0.0.5',
    'localhost.example.com',
    '127.0.0.1.example.com',
  ])('keeps the mysql2 protection for any other host (%s)', (host) => {
    expect(connectionSecurity(`mysql://u:p@${host}:3306/db`)).toEqual({
      allowPublicKeyRetrieval: false,
    });
  });

  it('is not fooled by a loopback name in the credentials', () => {
    expect(connectionSecurity('mysql://localhost:p@db.example.com/db')).toEqual({
      allowPublicKeyRetrieval: false,
    });
  });
});
