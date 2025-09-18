import { useEffect, useRef, useState } from "react";

function parseJwt(token) {
  const base64Url = token.split(".")[1]; // payload part
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const jsonPayload = decodeURIComponent(
    atob(base64)
      .split("")
      .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
      .join("")
  );
  return JSON.parse(jsonPayload);
}

export default function Callback() {
  const [status, setStatus] = useState("Processing callback...");
  const [error, setError] = useState("");
  const [tokenData, setTokenData] = useState(null);
  const [patientData, setPatientData] = useState([]);
  const isTokenAcquired = useRef(null);

  useEffect(() => {
    const run = async () => {
      try {
        isTokenAcquired.current = true;
        debugger;
        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");
        const iss =
          sessionStorage.getItem("iss") || url.searchParams.get("iss");

        if (!code) throw new Error("Missing authorization code");
        if (!iss) throw new Error("Missing FHIR server URL (iss)");

        setStatus("Fetching SMART configuration...");
        const smartConfigRes = await fetch(
          `${iss}/.well-known/smart-configuration`
        );
        if (!smartConfigRes.ok)
          throw new Error("Failed to load SMART configuration");
        const smartConfig = await smartConfigRes.json();

        const tokenEndpoint = smartConfig.token_endpoint;
        if (!tokenEndpoint) throw new Error("No token_endpoint found");

        setStatus("Exchanging code for token...");
        const body = new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: import.meta.env.VITE_REDIRECT_URI,
          client_id: import.meta.env.VITE_CLIENT_ID,
          client_secret: import.meta.env.VITE_CLIENT_SECRET,
          launch:
            sessionStorage.getItem("launch") || url.searchParams.get("launch"),
        });

        const tokenRes = await fetch(tokenEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body,
        });

        const data = await tokenRes.json();
        if (!tokenRes.ok) {
          throw new Error(`Token request failed: ${JSON.stringify(data)}`);
        }

        const res = await fetch(`${iss}/Patient`, {
          headers: {
            Authorization: `Bearer ${data.access_token}`,
            Accept: "application/fhir+json",
          },
        });
        const bundle = await res.json();
        setPatientData(bundle?.entry);

        sessionStorage.setItem("access_token", data.access_token);
        sessionStorage.setItem("patient", data.patient || "");
        setTokenData(data);
        setStatus("Token exchange successful");
      } catch (err) {
        console.error(err);
        setError(err.message || String(err));
        setStatus("Failed");
      }
    };
    if (!isTokenAcquired.current) {
      run();
    }
  }, []);

  return (
    <div style={{ padding: 16 }}>
      <h3>Callback</h3>
      <p>
        <strong>Status:</strong> {status}
      </p>
      {error && (
        <p style={{ color: "crimson" }}>
          <strong>Error:</strong> {error}
        </p>
      )}
      {tokenData && (
        <pre style={{ background: "#f4f4f4", padding: "8px" }}>
          {JSON.stringify(tokenData, null, 2)}
        </pre>
      )}
      <div>
        {tokenData && patientData && (
          <table>
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Name</th>
                <th>Gender</th>
                <th>Date of Birth</th>
              </tr>
            </thead>
            <tbody>
              {patientData.map(({ resource: patientObj }) => {
                const name = patientObj?.name?.[0];
                const fullName = name
                  ? `${name.family}, ${name.given?.join(" ")}`
                  : "Unknown";

                return (
                  <tr key={patientObj?.id}>
                    <td>{patientObj?.id || "N/A"}</td>
                    <td>{fullName}</td>
                    <td>{patientObj?.gender || "N/A"}</td>
                    <td>{patientObj?.birthDate || "N/A"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
