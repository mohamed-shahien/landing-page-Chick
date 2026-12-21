import { COUNTRY_CODES } from '../../../data/country-codes';
import { services } from '../../../data/services';

const endpoint = 'https://www.mariammjstudio.com/api/inquiries';
const fail = (status: number) => Response.json({ success: false }, { status });

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) return fail(415);
  if (request.headers.get('sec-fetch-site') === 'cross-site') return fail(403);
  if (Number(request.headers.get('content-length')) > 65536) return fail(413);
  const body = await request.json().catch(() => null);
  const field = (key: string): string => (typeof body?.[key] === 'string' ? body[key].trim() : '');
  const name = field('name');
  const email = field('email');
  const phone = field('phone');
  const country = field('country');
  const choice = field('service');
  const service = choice === 'Other' ? field('serviceOther') : choice;
  const budget = field('budget');
  const timeline = field('timeline') || undefined;
  const message = field('message');
  if (
    !name ||
    !/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(email) ||
    phone.length < 5 ||
    (!phone.startsWith('+') && !COUNTRY_CODES.some((c) => c.code === country)) ||
    !services.some(([value]) => value === choice) ||
    !service ||
    !budget ||
    message.length < 10
  ) {
    return fail(400);
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        name,
        email,
        phone: phone.startsWith('+') ? phone : country + ' ' + phone,
        service,
        budget,
        timeline,
        message,
      }),
    });
    if (!response.ok) return fail([400, 429].includes(response.status) ? response.status : 502);
    if ((await response.json()).success !== true) return fail(502);
    return Response.json({ success: true }, { status: 201 });
  } catch {
    return fail(502);
  }
}
