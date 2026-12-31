// The server side of Gloss: things a web page is not allowed to do by itself.
// Every request is a POST with { action, ... }.
import { answerQuestion } from './ask.ts';
import { findPicture } from './picture.ts';
import { getPublicKey, sendDueReminders, sendReminder } from './reminders.ts';
import { UserError } from './userError.ts';

const HEADERS = {
  'Access-Control-Allow-Origin': '*', // the sign-in protects this, not the address of the page
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: HEADERS });

const isSignedIn = async (request: Request) => {
  const [key] = Object.values(JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}'));
  const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: {
      apikey: String(key ?? Deno.env.get('SUPABASE_ANON_KEY')),
      Authorization: request.headers.get('Authorization') ?? '',
    },
  });
  return response.ok;
};

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: HEADERS });
  try {
    const body = await request.json();
    // Called by the database's timer, without a sign-in. It only sends reminders that are due,
    // each once a day, so calling it more often changes nothing.
    if (body.action === 'send-reminders') return reply({ sent: await sendDueReminders() });

    if (!(await isSignedIn(request))) return reply({ message: 'Sign in first.' }, 401);
    switch (body.action) {
      case 'picture':
        return reply({ cover: await findPicture(String(body.url)) });
      case 'ask':
        return reply({ answer: await answerQuestion(body.question, body.highlights) });
      case 'reminder-key':
        return reply({ key: await getPublicKey() });
      case 'test-reminder':
        return reply({ isSent: await sendReminder(String(body.endpoint)) });
      default:
        return reply({ message: 'Unknown action.' }, 400);
    }
  } catch (error) {
    if (error instanceof UserError) return reply({ message: error.message }, error.status);
    console.error(error);
    return reply({ message: 'The server had a problem. Try again later.' }, 500);
  }
});
