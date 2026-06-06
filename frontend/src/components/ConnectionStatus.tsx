interface Props {
  message?: string;
}

export function ConnectionStatus({ message = 'Live updates connected' }: Props) {
  return (
    <span className="connection-status" title={message}>
      <span className="connection-dot" />
      Live
    </span>
  );
}
