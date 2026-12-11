import { failure, type DbError, type MutationResult } from "@/lib/mutation-result";

/**
 * Stand-ins for real mutation functions, so the forms on /states run with no database. Each failure
 * is shaped like the error Supabase actually returns, and goes through the same mapping a real
 * mutation uses. In your app, write these with /new-mutation and call them through useClientMutation.
 */

const wait = () => new Promise((r) => setTimeout(r, 600));

// The address that is "already a member" and the one that "loses the connection". Generated, not real.
export const TAKEN_EMAIL = "taken@example.com";
export const OFFLINE_EMAIL = "offline@example.com";
export const TAKEN_PROJECT = "Taken";

export type InviteInput = { name: string; email: string; role: string };

export async function inviteMember(input: InviteInput): Promise<MutationResult<InviteInput>> {
  await wait();
  const email = input.email.toLowerCase();
  if (email === TAKEN_EMAIL) {
    const err: DbError = {
      code: "23505",
      message: 'duplicate key value violates unique constraint "members_email_key"',
      details: `Key (email)=(${email}) already exists.`,
    };
    return failure(err, { members_email_key: "email" });
  }
  if (email === OFFLINE_EMAIL) return failure({ message: "TypeError: Failed to fetch" });
  return { success: true, data: input };
}

export type ProjectInput = { name: string; description: string; owner: string; estimate: number };

export async function createProject(input: ProjectInput): Promise<MutationResult<ProjectInput>> {
  await wait();
  if (input.name.trim().toLowerCase() === TAKEN_PROJECT.toLowerCase()) {
    return failure(
      {
        code: "23505",
        message: 'duplicate key value violates unique constraint "projects_name_key"',
        details: `Key (name)=(${input.name}) already exists.`,
      },
      { projects_name_key: "name" },
    );
  }
  return { success: true, data: input };
}
