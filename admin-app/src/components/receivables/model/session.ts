// The signed-in person and the Receivables team, set by the screen before it draws.
export const session = {
  userId: '',
  userName: '',
  isSA: false,
  members: [] as { id: string; name: string }[],
};

export const setSession = (next: typeof session) => {
  Object.assign(session, next);
};

export const nameOf = (id: string | null | undefined) =>
  !id
    ? ''
    : id === session.userId
      ? session.userName
      : (session.members.find((m) => m.id === id)?.name ?? 'Team member');
