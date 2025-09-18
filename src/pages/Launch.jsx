import { useEffect } from "react";

export default function Launch() {
  useEffect(() => {
    const run = async () => {
      debugger;
      const params = new URLSearchParams(window.location.search);
      const iss = params.get("iss");
      const launch = params.get("launch");

      sessionStorage.setItem("iss", iss);
      sessionStorage.setItem("launch", launch);

      if (!iss || !launch) {
        console.error("Missing iss or launch parameter");
        return;
      }

      try {
        const configUrl = `${iss}/.well-known/smart-configuration`;
        const smartConfig = await fetch(configUrl).then((r) => r.json());
        debugger;
        const authUrl = new URL(smartConfig.authorization_endpoint);
        authUrl.search = new URLSearchParams({
          response_type: "code",
          client_id: import.meta.env.VITE_CLIENT_ID, //For Now, To be moved to env
          redirect_uri: import.meta.env.VITE_REDIRECT_URI,
          scope:
            "openid offline_access profile launch fhirUser user/Patient.read user/*.read",
          state: crypto.randomUUID(),
          aud: iss,
          launch,
        });

        window.location.href = authUrl.toString();
      } catch (err) {
        console.error("Error during launch flow", err);
      }
    };
    setTimeout(() => {
      run();
    }, 10000);
  }, []);

  return <p>Launching authorization…</p>;
}
