export type IgUser = {
  username: string;
  pk?: string;
  full_name?: string;
};

export type FollowDiffResult = {
  notFollowingBack: IgUser[];
  youDontFollowBack: IgUser[];
  mutuals: IgUser[];
};

/**
 * Computes the asymmetric follow differences between followers and following lists.
 * - notFollowingBack: accounts you follow who do not follow you back
 * - youDontFollowBack: accounts who follow you whom you do not follow back
 * - mutuals: accounts where both follow each other
 */
export function computeFollowDiff(
  followers: IgUser[],
  following: IgUser[]
): FollowDiffResult {
  const followerMap = new Map<string, IgUser>();
  for (const user of followers) {
    if (!user?.username) continue;
    const key = user.username.toLowerCase();
    if (!followerMap.has(key)) {
      followerMap.set(key, {
        username: user.username,
        pk: user.pk ? String(user.pk) : undefined,
        full_name: user.full_name || "",
      });
    }
  }

  const followingMap = new Map<string, IgUser>();
  for (const user of following) {
    if (!user?.username) continue;
    const key = user.username.toLowerCase();
    if (!followingMap.has(key)) {
      followingMap.set(key, {
        username: user.username,
        pk: user.pk ? String(user.pk) : undefined,
        full_name: user.full_name || "",
      });
    }
  }

  const notFollowingBack: IgUser[] = [];
  const mutuals: IgUser[] = [];

  for (const [key, user] of followingMap) {
    if (followerMap.has(key)) {
      mutuals.push(user);
    } else {
      notFollowingBack.push(user);
    }
  }

  const youDontFollowBack: IgUser[] = [];
  for (const [key, user] of followerMap) {
    if (!followingMap.has(key)) {
      youDontFollowBack.push(user);
    }
  }

  return { notFollowingBack, youDontFollowBack, mutuals };
}
