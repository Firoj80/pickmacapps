export {};

declare global {
  interface Window {
    minilytics?: {
      (command: "goal", name: string, details?: Record<string, string | number | boolean>): void;
      (
        command: "identify",
        user: { user_id: string; email?: string; name?: string },
      ): void;
      (command: "pageview"): void;
      attribution?: () => {
        ml_visitor_id?: string;
        ml_session_id?: string;
      };
    };
  }
}
