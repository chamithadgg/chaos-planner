import { randomBytes } from "crypto"

export interface SSOProvider {
  id: string
  name: string
  type: "saml" | "oauth" | "oidc"
  config: Record<string, any>
  enabled: boolean
}

export interface SAMLConfig {
  entityId: string
  ssoUrl: string
  x509Certificate: string
  attributeMapping: {
    email: string
    firstName: string
    lastName: string
    groups: string
  }
}

export interface OAuthConfig {
  clientId: string
  clientSecret: string
  authorizationUrl: string
  tokenUrl: string
  userInfoUrl: string
  scopes: string[]
}

export class SSOManager {
  private providers: Map<string, SSOProvider> = new Map()

  constructor() {
    this.initializeProviders()
  }

  private initializeProviders() {
    // Google OAuth
    this.providers.set("google", {
      id: "google",
      name: "Google",
      type: "oauth",
      config: {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth",
        tokenUrl: "https://oauth2.googleapis.com/token",
        userInfoUrl: "https://www.googleapis.com/oauth2/v2/userinfo",
        scopes: ["openid", "email", "profile"],
      },
      enabled: !!process.env.GOOGLE_CLIENT_ID,
    })

    // Microsoft Azure AD
    this.providers.set("azure", {
      id: "azure",
      name: "Microsoft Azure AD",
      type: "oidc",
      config: {
        clientId: process.env.AZURE_CLIENT_ID,
        clientSecret: process.env.AZURE_CLIENT_SECRET,
        tenantId: process.env.AZURE_TENANT_ID,
        authorizationUrl: `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}/oauth2/v2.0/authorize`,
        tokenUrl: `https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}/oauth2/v2.0/token`,
        userInfoUrl: "https://graph.microsoft.com/v1.0/me",
        scopes: ["openid", "email", "profile"],
      },
      enabled: !!process.env.AZURE_CLIENT_ID,
    })

    // Generic SAML
    this.providers.set("saml", {
      id: "saml",
      name: "SAML SSO",
      type: "saml",
      config: {
        entityId: process.env.SAML_ENTITY_ID,
        ssoUrl: process.env.SAML_SSO_URL,
        x509Certificate: process.env.SAML_X509_CERT,
        attributeMapping: {
          email: "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress",
          firstName: "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname",
          lastName: "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname",
          groups: "http://schemas.microsoft.com/ws/2008/06/identity/claims/groups",
        },
      },
      enabled: !!process.env.SAML_ENTITY_ID,
    })
  }

  getProvider(providerId: string): SSOProvider | undefined {
    return this.providers.get(providerId)
  }

  getEnabledProviders(): SSOProvider[] {
    return Array.from(this.providers.values()).filter((p) => p.enabled)
  }

  generateAuthUrl(providerId: string, redirectUri: string): string {
    const provider = this.getProvider(providerId)
    if (!provider) throw new Error("Provider not found")

    const state = randomBytes(32).toString("hex")
    const nonce = randomBytes(32).toString("hex")

    // Store state and nonce for validation
    this.storeAuthState(state, { providerId, redirectUri, nonce })

    if (provider.type === "oauth" || provider.type === "oidc") {
      const params = new URLSearchParams({
        client_id: provider.config.clientId,
        response_type: "code",
        scope: provider.config.scopes.join(" "),
        redirect_uri: redirectUri,
        state,
        nonce,
      })

      return `${provider.config.authorizationUrl}?${params.toString()}`
    }

    throw new Error("SAML not implemented in this example")
  }

  private storeAuthState(state: string, data: any) {
    // In production, store in Redis or database with expiration
    if (typeof window !== "undefined") {
      sessionStorage.setItem(`auth_state_${state}`, JSON.stringify(data))
    }
  }

  async exchangeCodeForToken(providerId: string, code: string, state: string): Promise<any> {
    const provider = this.getProvider(providerId)
    if (!provider) throw new Error("Provider not found")

    // Validate state
    const storedState = this.getStoredAuthState(state)
    if (!storedState) throw new Error("Invalid state")

    const response = await fetch(provider.config.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: provider.config.clientId,
        client_secret: provider.config.clientSecret,
        code,
        redirect_uri: storedState.redirectUri,
      }),
    })

    if (!response.ok) {
      throw new Error("Token exchange failed")
    }

    return response.json()
  }

  private getStoredAuthState(state: string): any {
    if (typeof window !== "undefined") {
      const stored = sessionStorage.getItem(`auth_state_${state}`)
      return stored ? JSON.parse(stored) : null
    }
    return null
  }

  async getUserInfo(providerId: string, accessToken: string): Promise<any> {
    const provider = this.getProvider(providerId)
    if (!provider) throw new Error("Provider not found")

    const response = await fetch(provider.config.userInfoUrl, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
    })

    if (!response.ok) {
      throw new Error("Failed to fetch user info")
    }

    return response.json()
  }
}

export const ssoManager = new SSOManager()
