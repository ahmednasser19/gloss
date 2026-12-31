// The server side of Gloss: things a web page is not allowed to do by itself.
// Every request is a POST with { action, ... }.
import { findArticle } from './article.ts';
import { findByPassage } from './feeds.ts';
import { findPicture } from './picture.ts';
import { type Server, saveFromPhone } from './save.ts';
import { getPublicKey, sendDueReminders, sendReminder } from './reminders.ts';

const HEADERS = {
  'Access-Control-Allow-Origin': '*', // the sign-in protects this, not the address of the page
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
};
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: HEADERS });

const PROJECT = Deno.env.get('SUPABASE_URL');
const [firstKey] = Object.values(JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}'));
const PUBLIC_KEY = String(firstKey ?? Deno.env.get('SUPABASE_ANON_KEY'));

const isSignedIn = async (request: Request) => {
  const response = await fetch(`${PROJECT}/auth/v1/user`, {
    headers: {
      apikey: PUBLIC_KEY,
      Authorization: request.headers.get('Authorization') ?? '',
    },
  });
  return response.ok;
};

// The database checks the connection code itself, so this needs no more rights than anybody has.
const run: Server['run'] = async (name, fields) => {
  const response = await fetch(`${PROJECT}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: PUBLIC_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  });
  return { data: await response.json(), isOk: response.ok };
};

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: HEADERS });
  try {
    const body = await request.json();
    // Called by the database's timer, without a sign-in. It only sends reminders that are due,
    // each once a day, so calling it more often changes nothing.
    if (body.action === 'send-reminders') return reply({ sent: await sendDueReminders() });

    // Called by the iPhone shortcut, which shows the answer as it is.
    if (body.action === 'save') {
      return new Response(await saveFromPhone(body, { run, findArticle, findByPassage }));
    }

    if (!(await isSignedIn(request))) return reply({ message: 'Sign in first.' }, 401);
    switch (body.action) {
      case 'picture':
        return reply({ cover: await findPicture(String(body.url)) });
      case 'reminder-key':
        return reply({ key: await getPublicKey() });
      case 'test-reminder':
        return reply({ isSent: await sendReminder(String(body.endpoint)) });
      default:
        return reply({ message: 'Unknown action.' }, 400);
    }
  } catch (error) {
    console.error(error);
    return reply({ message: 'The server had a problem. Try again later.' }, 500);
  }
});
