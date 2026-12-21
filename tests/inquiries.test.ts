import test from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../app/api/inquiries/route';

test('routes contact forms to the portfolio without exposing inquiry records', async (t) => {
  const fields = {
    name: 'Test',
    email: 'test@example.com',
    phone: '500000000',
    country: '+966',
    service: 'Other',
    serviceOther: 'تصميم متجر',
    budget: '500',
    message: 'Test project details',
  };
  const send = (changes: Partial<typeof fields> = {}) =>
    POST(
      new Request('https://themechic.com/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, ...changes }),
      }),
    );
  const calls: Record<string, string>[] = [];
  let status = 201;
  t.mock.method(globalThis, 'fetch', async (target: string, init: RequestInit) => {
    assert.equal(target, 'https://www.mariammjstudio.com/api/inquiries');
    calls.push(JSON.parse(String(init.body)));
    return Response.json({ success: status === 201, data: { id: 'private' } }, { status });
  });
  assert.equal((await send({ serviceOther: '' })).status, 400);
  assert.equal((await send({ message: 'short' })).status, 400);
  assert.equal(calls.length, 0);
  assert.deepEqual(await (await send()).json(), { success: true });
  assert.deepEqual(calls[0], {
    name: fields.name,
    email: fields.email,
    phone: '+966 500000000',
    service: fields.serviceOther,
    budget: fields.budget,
    message: fields.message,
  });
  status = 429;
  assert.equal((await send({ service: 'Logo Design', phone: '+20123456789' })).status, 429);
  assert.equal(calls[1].phone, '+20123456789');
  assert.equal(calls[1].service, 'Logo Design');
});
