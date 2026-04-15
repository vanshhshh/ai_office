export default async function OnboardingLayout({
  children
}: {
  children: React.ReactNode;
}): Promise<JSX.Element> {
  return <div className="min-h-screen">{children}</div>;
}
