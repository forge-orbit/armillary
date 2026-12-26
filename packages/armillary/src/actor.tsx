import { HumanAvatar } from "./avatar.tsx";
import { AgentAvatar } from "./harness.tsx";

/** Standalone structural actor union compatible with Orrery's contract. */
export type HumanActor = {
  humanId: string;
  displayName: string;
  avatarUrl?: string | null;
  agentId?: null | undefined;
};

export type AgentActor = {
  agentId: string;
  displayName: string;
  avatarUrl?: string | null;
  harness?: string | null;
};

export type Actor = HumanActor | AgentActor;

/** Render the avatar for a mixed Human-or-Agent actor union. */
export function ActorAvatar({ actor }: { actor: Actor }) {
  if (actor.agentId != null) {
    return <AgentAvatar name={actor.displayName} harness={actor.harness} size={16} />;
  }
  return (
    <HumanAvatar
      name={actor.displayName}
      avatarUrl={actor.avatarUrl ?? null}
      size="xsm"
      tooltip={false}
    />
  );
}
