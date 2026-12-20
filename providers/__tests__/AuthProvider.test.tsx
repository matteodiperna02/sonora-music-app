import React from "react";
import { Text } from "react-native";
import { act, render, screen, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/providers/AuthProvider";

jest.mock("@/lib/supabase");
const { supabase, mockQueryResult } =
  jest.requireMock<typeof import("@/lib/__mocks__/supabase")>("@/lib/supabase");

type AuthCallback = (event: string, session: unknown) => void;

const fakeSession = { user: { id: "u1" }, access_token: "token" };

function Probe() {
  const { loading, session, profile } = useAuth();
  return (
    <Text>
      {loading ? "loading" : session ? `signed-in:${profile?.display_name ?? "-"}` : "signed-out"}
    </Text>
  );
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

let queryClient: QueryClient;

// gcTime: Infinity schedules no garbage-collection timers, so Jest can exit.
function createTestQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
}

async function renderProvider() {
  queryClient = createTestQueryClient();
  await render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockQueryResult({ data: null });
});

describe("AuthProvider", () => {
  it("stays loading until the stored session has been read", async () => {
    const pending = deferred<{ data: { session: unknown }; error: null }>();
    supabase.auth.getSession.mockReturnValueOnce(pending.promise as never);

    await renderProvider();
    expect(screen.getByText("loading")).toBeTruthy();

    mockQueryResult({ data: { id: "u1", display_name: "Luna" } });
    await act(async () => pending.resolve({ data: { session: fakeSession }, error: null }));

    await waitFor(() => expect(screen.getByText("signed-in:Luna")).toBeTruthy());
    expect(supabase.from).toHaveBeenCalledWith("profiles");
  });

  it("ends loading signed out when there is no stored session", async () => {
    await renderProvider();
    await waitFor(() => expect(screen.getByText("signed-out")).toBeTruthy());
  });

  it("clears the query cache and the session on SIGNED_OUT", async () => {
    supabase.auth.getSession.mockResolvedValueOnce({ data: { session: fakeSession }, error: null } as never);
    await renderProvider();
    await waitFor(() => expect(screen.getByText(/signed-in/)).toBeTruthy());

    queryClient.setQueryData(["recent-tracks"], [{ id: "t1" }]);
    const onChange = (supabase.auth.onAuthStateChange.mock.calls[0] as unknown as [AuthCallback])[0];
    await act(async () => onChange("SIGNED_OUT", null));

    expect(screen.getByText("signed-out")).toBeTruthy();
    expect(queryClient.getQueryData(["recent-tracks"])).toBeUndefined();
  });

  it("passes the display name to sign-up metadata (the DB trigger creates the profile)", async () => {
    let api: ReturnType<typeof useAuth> | undefined;
    function Capture() {
      api = useAuth();
      return null;
    }
    await render(
      <QueryClientProvider client={createTestQueryClient()}>
        <AuthProvider>
          <Capture />
        </AuthProvider>
      </QueryClientProvider>,
    );
    await act(async () => {
      await api!.emailSignup("a@example.test", "secret-123", "Luna");
    });
    expect(supabase.auth.signUp).toHaveBeenCalledWith({
      email: "a@example.test",
      password: "secret-123",
      options: { data: { display_name: "Luna" } },
    });
    expect(supabase.from).not.toHaveBeenCalledWith("profiles");
  });
});
