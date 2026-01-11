export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          action_description: string | null
          action_type: string
          admin_id: string
          created_at: string
          details: Json | null
          id: string
          ip_address: string | null
          target_user_id: string | null
          user_agent: string | null
        }
        Insert: {
          action_description?: string | null
          action_type: string
          admin_id: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          target_user_id?: string | null
          user_agent?: string | null
        }
        Update: {
          action_description?: string | null
          action_type?: string
          admin_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          target_user_id?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      admin_notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          metadata: Json | null
          severity: string
          title: string
          type: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          metadata?: Json | null
          severity?: string
          title: string
          type?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          metadata?: Json | null
          severity?: string
          title?: string
          type?: string
        }
        Relationships: []
      }
      avaliacao_instagram: {
        Row: {
          created_at: string
          extracted_data: Json
          id: string
          perfil_instagram: string
          scores: Json
          screenshot_url: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          extracted_data: Json
          id?: string
          perfil_instagram: string
          scores: Json
          screenshot_url: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          extracted_data?: Json
          id?: string
          perfil_instagram?: string
          scores?: Json
          screenshot_url?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      credit_transactions: {
        Row: {
          amount: number
          balance_after: number
          created_at: string | null
          credit_type: string
          description: string | null
          id: string
          metadata: Json | null
          transaction_type: string
          user_id: string
        }
        Insert: {
          amount: number
          balance_after: number
          created_at?: string | null
          credit_type: string
          description?: string | null
          id?: string
          metadata?: Json | null
          transaction_type: string
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          created_at?: string | null
          credit_type?: string
          description?: string | null
          id?: string
          metadata?: Json | null
          transaction_type?: string
          user_id?: string
        }
        Relationships: []
      }
      fanometro: {
        Row: {
          alcance: number
          cpm: number | null
          created_at: string
          crescimento_total: number | null
          custo_por_seguidor: number | null
          custo_por_visita: number | null
          data_inicio: string
          data_termino: string | null
          id: string
          impressoes_totais: number
          investimento: number
          link_vse: string | null
          nome_campanha: string
          seguidores_antes: number
          seguidores_depois: number
          updated_at: string
          user_id: string
          visitas_perfil_antes: number
          visitas_perfil_depois: number
          visualizacoes_video: number
        }
        Insert: {
          alcance?: number
          cpm?: number | null
          created_at?: string
          crescimento_total?: number | null
          custo_por_seguidor?: number | null
          custo_por_visita?: number | null
          data_inicio: string
          data_termino?: string | null
          id?: string
          impressoes_totais?: number
          investimento?: number
          link_vse?: string | null
          nome_campanha: string
          seguidores_antes?: number
          seguidores_depois?: number
          updated_at?: string
          user_id: string
          visitas_perfil_antes?: number
          visitas_perfil_depois?: number
          visualizacoes_video?: number
        }
        Update: {
          alcance?: number
          cpm?: number | null
          created_at?: string
          crescimento_total?: number | null
          custo_por_seguidor?: number | null
          custo_por_visita?: number | null
          data_inicio?: string
          data_termino?: string | null
          id?: string
          impressoes_totais?: number
          investimento?: number
          link_vse?: string | null
          nome_campanha?: string
          seguidores_antes?: number
          seguidores_depois?: number
          updated_at?: string
          user_id?: string
          visitas_perfil_antes?: number
          visitas_perfil_depois?: number
          visualizacoes_video?: number
        }
        Relationships: []
      }
      notificacao: {
        Row: {
          acao_url: string | null
          created_at: string
          icone: string | null
          id: string
          lida: boolean
          mensagem: string
          tipo: Database["public"]["Enums"]["tipo_notificacao"]
          titulo: string
          user_id: string
        }
        Insert: {
          acao_url?: string | null
          created_at?: string
          icone?: string | null
          id?: string
          lida?: boolean
          mensagem: string
          tipo?: Database["public"]["Enums"]["tipo_notificacao"]
          titulo: string
          user_id: string
        }
        Update: {
          acao_url?: string | null
          created_at?: string
          icone?: string | null
          id?: string
          lida?: boolean
          mensagem?: string
          tipo?: Database["public"]["Enums"]["tipo_notificacao"]
          titulo?: string
          user_id?: string
        }
        Relationships: []
      }
      plano_marketing: {
        Row: {
          alcance_negocio: string
          analise_gerada: Json | null
          bairro: string
          cidade: string
          created_at: string
          descricao_negocio: string
          endereco_completo: string
          estado: string
          id: string
          nome_empresa: string
          porte_empresa: Database["public"]["Enums"]["porte_empresa_type"]
          regiao_atendimento: string
          tipo_negocio: string
          updated_at: string
          user_id: string
        }
        Insert: {
          alcance_negocio: string
          analise_gerada?: Json | null
          bairro: string
          cidade: string
          created_at?: string
          descricao_negocio: string
          endereco_completo: string
          estado: string
          id?: string
          nome_empresa: string
          porte_empresa: Database["public"]["Enums"]["porte_empresa_type"]
          regiao_atendimento: string
          tipo_negocio: string
          updated_at?: string
          user_id: string
        }
        Update: {
          alcance_negocio?: string
          analise_gerada?: Json | null
          bairro?: string
          cidade?: string
          created_at?: string
          descricao_negocio?: string
          endereco_completo?: string
          estado?: string
          id?: string
          nome_empresa?: string
          porte_empresa?: Database["public"]["Enums"]["porte_empresa_type"]
          regiao_atendimento?: string
          tipo_negocio?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          cargo: Database["public"]["Enums"]["cargo_type"] | null
          cnpj: string | null
          cpf: string | null
          created_at: string
          deactivated_at: string | null
          deactivated_by: string | null
          email: string
          faixa_faturamento:
            | Database["public"]["Enums"]["faixa_faturamento_type"]
            | null
          full_name: string
          id: string
          instagram_handle: string | null
          is_active: boolean
          last_login_at: string | null
          login_count: number
          login_expiration: string | null
          nome_empresa: string | null
          remember_login: boolean | null
          segmento: string | null
          seguidores_iniciais: number | null
          updated_at: string
        }
        Insert: {
          cargo?: Database["public"]["Enums"]["cargo_type"] | null
          cnpj?: string | null
          cpf?: string | null
          created_at?: string
          deactivated_at?: string | null
          deactivated_by?: string | null
          email: string
          faixa_faturamento?:
            | Database["public"]["Enums"]["faixa_faturamento_type"]
            | null
          full_name: string
          id: string
          instagram_handle?: string | null
          is_active?: boolean
          last_login_at?: string | null
          login_count?: number
          login_expiration?: string | null
          nome_empresa?: string | null
          remember_login?: boolean | null
          segmento?: string | null
          seguidores_iniciais?: number | null
          updated_at?: string
        }
        Update: {
          cargo?: Database["public"]["Enums"]["cargo_type"] | null
          cnpj?: string | null
          cpf?: string | null
          created_at?: string
          deactivated_at?: string | null
          deactivated_by?: string | null
          email?: string
          faixa_faturamento?:
            | Database["public"]["Enums"]["faixa_faturamento_type"]
            | null
          full_name?: string
          id?: string
          instagram_handle?: string | null
          is_active?: boolean
          last_login_at?: string | null
          login_count?: number
          login_expiration?: string | null
          nome_empresa?: string | null
          remember_login?: boolean | null
          segmento?: string | null
          seguidores_iniciais?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      secure_config: {
        Row: {
          created_at: string | null
          id: string
          key: string
          value: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          key: string
          value: string
        }
        Update: {
          created_at?: string | null
          id?: string
          key?: string
          value?: string
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          billing_period: string
          created_at: string
          currency: string
          description: string | null
          features: Json | null
          id: string
          is_active: boolean
          is_default: boolean
          monthly_credits: number
          name: string
          price: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          billing_period?: string
          created_at?: string
          currency?: string
          description?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          monthly_credits?: number
          name: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          billing_period?: string
          created_at?: string
          currency?: string
          description?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          monthly_credits?: number
          name?: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value: Json
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      user_credits: {
        Row: {
          created_at: string | null
          credit_type: string
          credits_remaining: number
          credits_total: number
          id: string
          reset_date: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          credit_type: string
          credits_remaining?: number
          credits_total?: number
          id?: string
          reset_date: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          credit_type?: string
          credits_remaining?: number
          credits_total?: number
          id?: string
          reset_date?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_subscriptions: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string
          end_date: string | null
          id: string
          last_payment_date: string | null
          next_billing_date: string | null
          payment_method: string | null
          plan_id: string | null
          start_date: string
          status: string
          trial_ends_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          last_payment_date?: string | null
          next_billing_date?: string | null
          payment_method?: string | null
          plan_id?: string | null
          start_date?: string
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          last_payment_date?: string | null
          next_billing_date?: string | null
          payment_method?: string | null
          plan_id?: string | null
          start_date?: string
          status?: string
          trial_ends_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      vse_roteiro: {
        Row: {
          created_at: string
          duracao_estimada: string
          id: string
          observacoes_edicao: string | null
          plano_marketing_id: string | null
          roteiro_detalhado: Json
          tipo_campanha: Database["public"]["Enums"]["tipo_campanha"] | null
          titulo_impactante: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          duracao_estimada: string
          id?: string
          observacoes_edicao?: string | null
          plano_marketing_id?: string | null
          roteiro_detalhado: Json
          tipo_campanha?: Database["public"]["Enums"]["tipo_campanha"] | null
          titulo_impactante: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          duracao_estimada?: string
          id?: string
          observacoes_edicao?: string | null
          plano_marketing_id?: string | null
          roteiro_detalhado?: Json
          tipo_campanha?: Database["public"]["Enums"]["tipo_campanha"] | null
          titulo_impactante?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vse_roteiro_plano_marketing_id_fkey"
            columns: ["plano_marketing_id"]
            isOneToOne: false
            referencedRelation: "plano_marketing"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_adjust_credits: {
        Args: {
          p_amount: number
          p_operation: string
          p_reason?: string
          p_user_id: string
        }
        Returns: boolean
      }
      admin_set_user_role: {
        Args: {
          p_action?: string
          p_role: Database["public"]["Enums"]["app_role"]
          p_user_id: string
        }
        Returns: boolean
      }
      admin_toggle_user_status: {
        Args: { p_is_active: boolean; p_reason?: string; p_user_id: string }
        Returns: boolean
      }
      consume_credit: {
        Args: { p_credit_type: string; p_metadata?: Json; p_user_id: string }
        Returns: boolean
      }
      create_admin_notification: {
        Args: {
          p_message: string
          p_metadata?: Json
          p_severity?: string
          p_title: string
          p_type: string
        }
        Returns: string
      }
      decrypt_pii:
        | { Args: { ciphertext: string }; Returns: string }
        | {
            Args: { ciphertext: string; encryption_key: string }
            Returns: string
          }
      encrypt_pii:
        | { Args: { plaintext: string }; Returns: string }
        | {
            Args: { encryption_key: string; plaintext: string }
            Returns: string
          }
      get_admin_stats: { Args: never; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      initialize_user_credits: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      log_admin_action: {
        Args: {
          p_action_description: string
          p_action_type: string
          p_details?: Json
          p_target_user_id?: string
        }
        Returns: string
      }
      reset_monthly_credits: { Args: never; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "user" | "super_admin"
      cargo_type:
        | "CEO"
        | "Diretor"
        | "Gerente"
        | "Coordenador"
        | "Supervisor"
        | "Analista"
        | "Assistente"
        | "Consultor"
        | "Sócio"
        | "Proprietário"
        | "Empreendedor"
        | "Outro"
      faixa_faturamento_type:
        | "Até R$ 500 mil"
        | "R$ 500 mil a R$ 2 milhões"
        | "R$ 2 milhões a R$ 10 milhões"
        | "Acima de R$ 10 milhões"
        | "Prefiro não informar"
      porte_empresa_type:
        | "Microempresa"
        | "Pequena empresa"
        | "Média empresa"
        | "Grande empresa"
      tipo_campanha: "vse" | "nova_modalidade"
      tipo_notificacao: "info" | "sucesso" | "aviso" | "erro"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user", "super_admin"],
      cargo_type: [
        "CEO",
        "Diretor",
        "Gerente",
        "Coordenador",
        "Supervisor",
        "Analista",
        "Assistente",
        "Consultor",
        "Sócio",
        "Proprietário",
        "Empreendedor",
        "Outro",
      ],
      faixa_faturamento_type: [
        "Até R$ 500 mil",
        "R$ 500 mil a R$ 2 milhões",
        "R$ 2 milhões a R$ 10 milhões",
        "Acima de R$ 10 milhões",
        "Prefiro não informar",
      ],
      porte_empresa_type: [
        "Microempresa",
        "Pequena empresa",
        "Média empresa",
        "Grande empresa",
      ],
      tipo_campanha: ["vse", "nova_modalidade"],
      tipo_notificacao: ["info", "sucesso", "aviso", "erro"],
    },
  },
} as const
