// PlatformKnowledge.tsx - PROPERLY STYLED with Compass Color System
// src/components/PlatformKnowledge.tsx
// v2.2.0 - Matches Compass visual standards, vibrant mode, proper contrast

import React, { useState, useRef, useEffect } from 'react';
import { Search, Plus, X, ExternalLink, ChevronDown, ChevronUp, GitBranch, FileText, Map, Youtube, Zap } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import { categoryColors, statusColors } from '../constants/colors';
import { getVibrantColor } from '../utils/d3-helpers';
import UnifiedCard from './ui/UnifiedCard';
import Button from './ui/Button';

interface TechnicalLink {
  id: string;
  title: string;
  url: string;
  type: 'gitlab' | 'docs' | 'diagram' | 'notes' | 'external' | 'dashboard' | 'video';
  description?: string;
}

interface LearningItem {
  id: string;
  title: string;
  subtitle: string;
  level: 'strategic' | 'tactical';
  topicId: string;
  source: string;
  date: string;
  depth: 'deep' | 'building' | 'shallow';
  content: {
    overview: string;
    technicalDetails: string[];
    keyTakeaways: string[];
    diagrams: {
      title: string;
      mermaid: string;
    }[];
  };
  links: TechnicalLink[];
  tags: string[];
  evidenceCount: number;
}

interface Topic {
  id: string;
  name: string;
  emoji: string;
  description: string;
  categoryColor: keyof typeof categoryColors;
}

const PlatformKnowledge: React.FC = () => {
  const { isDark, isVibrantMode } = useTheme();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [showAddLinkModal, setShowAddLinkModal] = useState(false);
  const [linkModalItemId, setLinkModalItemId] = useState<string | null>(null);
  const [mermaidReady, setMermaidReady] = useState(false);
  const [newLink, setNewLink] = useState({
    title: '',
    url: '',
    type: 'gitlab' as TechnicalLink['type'],
    description: ''
  });
  const contentRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  // Initialize Mermaid with theme
  useEffect(() => {
    if ((window as any).mermaid) {
      setMermaidReady(true);
      (window as any).mermaid.initialize({
        startOnLoad: false,
        theme: isDark ? 'dark' : 'default',
        themeVariables: {
          primaryColor: isDark ? '#334155' : '#e0e7ff',
          primaryTextColor: isDark ? '#f1f5f9' : '#1e293b',
          primaryBorderColor: isDark ? '#64748b' : '#6366f1',
          lineColor: isDark ? '#64748b' : '#6366f1',
          secondaryColor: isDark ? '#1e293b' : '#ddd6fe',
          tertiaryColor: isDark ? '#0f172a' : '#c7d2fe'
        },
        flowchart: {
          curve: 'basis',
          padding: 20,
          nodeSpacing: 50,
          rankSpacing: 50
        }
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js';
    script.async = true;
    script.onload = () => {
      if ((window as any).mermaid) {
        (window as any).mermaid.initialize({
          startOnLoad: false,
          theme: isDark ? 'dark' : 'default',
          themeVariables: {
            primaryColor: isDark ? '#334155' : '#e0e7ff',
            primaryTextColor: isDark ? '#f1f5f9' : '#1e293b',
            primaryBorderColor: isDark ? '#64748b' : '#6366f1',
            lineColor: isDark ? '#64748b' : '#6366f1',
            secondaryColor: isDark ? '#1e293b' : '#ddd6fe',
            tertiaryColor: isDark ? '#0f172a' : '#c7d2fe'
          },
          flowchart: {
            curve: 'basis',
            padding: 20,
            nodeSpacing: 50,
            rankSpacing: 50
          }
        });
        setMermaidReady(true);
      }
    };

    if (!document.querySelector('script[src*="mermaid"]')) {
      document.head.appendChild(script);
    }
  }, [isDark]);

  // Render Mermaid when items expand
  useEffect(() => {
    if (mermaidReady && (window as any).mermaid && expandedItems.size > 0) {
      setTimeout(() => {
        (window as any).mermaid.run({
          querySelector: '.mermaid'
        }).catch((err: any) => console.error('Mermaid error:', err));
      }, 150);
    }
  }, [mermaidReady, expandedItems, isDark]);

  const topics: Topic[] = [
    { id: 'all', name: 'All Topics', emoji: '📚', description: 'View everything', categoryColor: 'technical' },
    { id: 'platform-architecture', name: 'Platform Architecture', emoji: '🏗️', description: 'System design, Instrumentor, Switchboard', categoryColor: 'strategic' },
    { id: 'core-components', name: 'Core Components', emoji: '⚙️', description: 'Gitaly, Sidekiq, GET, Tenctl', categoryColor: 'technical' },
    { id: 'security-integration', name: 'Security & Integration', emoji: '🔐', description: 'SSO, IAM, authentication', categoryColor: 'delivery' },
    { id: 'operational-patterns', name: 'Operational Patterns', emoji: '🔥', description: 'Observability, incidents, GDCMOC', categoryColor: 'leadership' }
  ];

  // Full data with proper Mermaid that respects dark/light mode
  const learningItems: LearningItem[] = [
    {
      id: 'instrumentor-stages',
      title: 'Instrumentor 4-Stage Provisioning',
      subtitle: 'Complete tenant deployment pipeline (~90 min total)',
      level: 'strategic',
      topicId: 'platform-architecture',
      source: 'Craig Miskell',
      date: 'Dec 17, 2025',
      depth: 'deep',
      content: {
        overview: 'Instrumentor provisions complete GitLab tenant infrastructure through 4 sequential stages. Understanding this flow is critical for discussing deployment, troubleshooting provisioning issues, and guiding team on infrastructure automation.',
        technicalDetails: [
          '**Stage 1a - Prepare (~5 min):** AWS account bootstrapping. Configure barest minimal things. Just enough to kickoff Stage 1b. Multiple tenants can share one AWS account (UAT example). Sets up base IAM roles, enables AWS services.',
          '**Stage 1b - Onboard (~10 min):** Per-tenant bootstrapping. SES, IAM policies, DNS, Elastic IPs. Tenant-specific resources enabling Stage 2.',
          '**Stage 2 - Provision (~3 min - FAST!):** Pure Terraform. RDS, VMs, EKS. Craig: "Very quick stage only takes couple of minutes" - NOT 15-20 min!',
          '**Stage 3 - Configure (~45 min - LONGEST):** TF → Ansible → Helm → TF. Pre-TF: SAML secrets. Ansible: Gitaly VMs. Helm: Rails/Sidekiq. Post-TF: Observability.',
          '**Future:** Gitaly K8s migration eliminates Ansible. Stage 3 becomes: Pre-TF → Helm (everything!) → Post-TF.'
        ],
        keyTakeaways: [
          'Account (1a) vs Tenant (1b) vs Infrastructure (2) vs Software (3) separation',
          'Stage 2 FAST (couple min) - pure Terraform, no app deployment',
          'Stage 3 LONGEST (45 min) - actual GitLab software deployment',
          'Ansible exists for Gitaly VMs - eliminated with K8s',
          'Each stage enables next - cannot skip'
        ],
        diagrams: [
          {
            title: '4-Stage Timeline (Proportional Duration)',
            mermaid: `%%{init: {'theme':'base', 'themeVariables': { 'fontSize':'16px'}}}%%
graph LR
    A["Stage 1a<br/>Prepare<br/>~5 min"] --> B["Stage 1b<br/>Onboard<br/>~10 min"]
    B --> C["Stage 2<br/>Provision<br/>~3 min<br/>⚡ FAST!"]
    C --> D["Stage 3<br/>Configure<br/>~45 min<br/>📍 LONGEST"]

    classDef stage1a fill:#e0e7ff,stroke:#6366f1,stroke-width:3px,color:#1e293b
    classDef stage1b fill:#ddd6fe,stroke:#8b5cf6,stroke-width:3px,color:#1e293b
    classDef stage2 fill:#bae6fd,stroke:#0ea5e9,stroke-width:3px,color:#1e293b
    classDef stage3 fill:#fecaca,stroke:#ef4444,stroke-width:4px,color:#1e293b

    class A stage1a
    class B stage1b
    class C stage2
    class D stage3`
          },
          {
            title: 'Stage 3 Internal Flow (Most Complex)',
            mermaid: `%%{init: {'theme':'base'}}%%
graph LR
    A["Pre-Ansible TF<br/>SAML Secrets<br/>IAM Roles"] --> B["Ansible<br/>Configure Gitaly VMs<br/>Install Software"]
    B --> C["Helm Charts<br/>Rails, Sidekiq<br/>K8s Services"]
    C --> D["Post-Ansible TF<br/>Prometheus<br/>Grafana<br/>Observability"]

    classDef preTF fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#1e293b
    classDef ansible fill:#fecaca,stroke:#ef4444,stroke-width:3px,color:#1e293b
    classDef helm fill:#bbf7d0,stroke:#10b981,stroke-width:2px,color:#1e293b
    classDef postTF fill:#ddd6fe,stroke:#8b5cf6,stroke-width:2px,color:#1e293b

    class A preTF
    class B ansible
    class C helm
    class D postTF`
          },
          {
            title: 'Future State (After Gitaly K8s)',
            mermaid: `%%{init: {'theme':'base'}}%%
graph LR
    A["Pre-TF<br/>Secrets & Config"] --> B["Helm Charts<br/>EVERYTHING!<br/>Gitaly + Rails + Sidekiq"]
    B --> C["Post-TF<br/>Observability"]

    X["❌ Ansible<br/>ELIMINATED!"]

    classDef active fill:#bbf7d0,stroke:#10b981,stroke-width:4px,color:#1e293b
    classDef support fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#1e293b
    classDef removed fill:#fee2e2,stroke:#ef4444,stroke-width:2px,stroke-dasharray:5 5,color:#dc2626

    class B active
    class A,C support
    class X removed`
          }
        ]
      },
      links: [
        { id: 'l1', title: 'GitLab Dedicated Architecture Docs', url: 'https://docs.gitlab.com/administration/dedicated/architecture/', type: 'docs' }
      ],
      tags: ['instrumentor', 'terraform', 'provisioning', 'ansible', 'helm'],
      evidenceCount: 2
    },
    {
      id: 'switchboard-amp',
      title: 'Switchboard & Amp Orchestration',
      subtitle: 'Global config vs tenant-specific provisioning',
      level: 'tactical',
      topicId: 'platform-architecture',
      source: 'Craig Miskell',
      date: 'Dec 3, 2025',
      depth: 'building',
      content: {
        overview: 'Switchboard handles global configuration shared across all tenants, while Amp manages per-tenant provisioning and AWS account interactions.',
        technicalDetails: [
          '**Switchboard (Global):** Central control plane. Tenant-agnostic settings: regions, DNS zones, global IAM.',
          '**Amp (Tenant):** Per-tenant operations. Configures roles/policies, enables services. k8s Batch Jobs.',
          '**Integration:** Craig: "Instrumentor operates on tenant FROM Amp. Each provider assumes role in tenant."',
          '**Cross-Account:** "Need Amp to assume role from hub to management account."'
        ],
        keyTakeaways: [
          'Switchboard = global, Amp = tenant-specific',
          'Amp orchestrates Instrumentor per tenant',
          'IAM role assumption for cross-account ops',
          'k8s Batch Jobs handle async provisioning'
        ],
        diagrams: [
          {
            title: 'Orchestration Layer Flow',
            mermaid: `%%{init: {'theme':'base'}}%%
graph TB
    SW["Switchboard<br/>Global Config<br/>All Tenants"] --> AMP["Amp<br/>Tenant Provisioner<br/>Per-Tenant Ops"]
    AMP --> INST["Instrumentor<br/>4-Stage Flow"]
    INST --> AWS["Customer AWS<br/>Isolated Account"]
    AWS --> HA["HA Primary"]
    AWS --> GEO["Geo Secondary<br/>DR"]

    classDef global fill:#ddd6fe,stroke:#8b5cf6,stroke-width:3px,color:#1e293b
    classDef tenant fill:#bfdbfe,stroke:#3b82f6,stroke-width:3px,color:#1e293b
    classDef process fill:#bbf7d0,stroke:#10b981,stroke-width:2px,color:#1e293b
    classDef customer fill:#fecaca,stroke:#f87171,stroke-width:2px,stroke-dasharray:5 5,color:#1e293b
    classDef instance fill:#fed7aa,stroke:#f97316,stroke-width:2px,color:#1e293b

    class SW global
    class AMP tenant
    class INST process
    class AWS customer
    class HA,GEO instance`
          },
          {
            title: 'IAM Role Assumption',
            mermaid: `%%{init: {'theme':'base'}}%%
graph LR
    AMP["Amp<br/>Hub Account"] -->|sts:AssumeRole| ROLE["IAM Role<br/>Tenant Account"]
    ROLE --> CRED["Temporary<br/>Credentials"]
    CRED --> OPS["Provision<br/>Resources"]

    classDef hub fill:#bfdbfe,stroke:#3b82f6,stroke-width:3px,color:#1e293b
    classDef security fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#1e293b
    classDef action fill:#bbf7d0,stroke:#10b981,stroke-width:2px,color:#1e293b

    class AMP hub
    class ROLE,CRED security
    class OPS action`
          }
        ]
      },
      links: [
        { id: 'l2', title: 'Dedicated Organization AWS', url: 'https://gitlab.com/gitlab-com/gl-infra/gitlab-dedicated/dedicated-organization-aws', type: 'gitlab' }
      ],
      tags: ['switchboard', 'amp', 'orchestration', 'iam'],
      evidenceCount: 0
    },
    {
      id: 'dedicated-architecture',
      title: 'GitLab Dedicated Architecture Decisions',
      subtitle: 'Key architectural choices and trade-offs',
      level: 'strategic',
      topicId: 'platform-architecture',
      source: 'GitLab Docs + Craig',
      date: 'Nov 26, 2025',
      depth: 'deep',
      content: {
        overview: 'GitLab Dedicated makes specific architectural decisions differentiating it from .com. Understanding these trade-offs enables informed technical discussions.',
        technicalDetails: [
          '**Tenant Isolation:** One AWS account per customer. Strongest security. NOT shared infrastructure.',
          '**Gitaly:** Sharded across VMs (NOT Praefect). Manual weights. Simpler for our scale.',
          '**Geo:** DR only (NOT active-active). HA primary + Geo secondary. Simpler operations.',
          '**Load Balancer:** NLB Layer 4 (NOT ALB). PrivateLink REQUIRED for migrations. ALB incompatible.',
          '**Connectivity:** AWS PrivateLink optional for private connectivity. Required for migrations.'
        ],
        keyTakeaways: [
          'Full AWS account isolation = strongest security',
          'Sharded Gitaly simpler than Praefect for our scale',
          'NLB not ALB because PrivateLink requirement',
          'Geo DR-only simplifies operations'
        ],
        diagrams: [
          {
            title: 'Tenant Isolation Model',
            mermaid: `%%{init: {'theme':'base'}}%%
graph TB
    subgraph CA["Customer A<br/>Isolated AWS Account"]
        VPC_A["VPC"] --> RDS_A["RDS"]
        VPC_A --> EKS_A["EKS"]
        VPC_A --> GIT_A["Gitaly VMs"]
    end

    subgraph CB["Customer B<br/>Isolated AWS Account"]
        VPC_B["VPC"] --> RDS_B["RDS"]
        VPC_B --> EKS_B["EKS"]
        VPC_B["Gitaly VMs"]
    end

    SW["Switchboard<br/>Global"] --> CA
    SW --> CB

    classDef customer fill:#e0e7ff,stroke:#6366f1,stroke-width:3px,color:#1e293b
    classDef control fill:#ddd6fe,stroke:#8b5cf6,stroke-width:2px,color:#1e293b
    classDef resource fill:#bae6fd,stroke:#3b82f6,stroke-width:1px,color:#1e293b

    class CA,CB customer
    class SW control
    class VPC_A,RDS_A,EKS_A,GIT_A,VPC_B,RDS_B,EKS_B,GIT_B resource`
          },
          {
            title: 'NLB vs ALB Decision',
            mermaid: `%%{init: {'theme':'base'}}%%
graph TB
    REQ["Requirement:<br/>PrivateLink<br/>for Migrations"] --> CHOICE{Load Balancer<br/>Choice}

    CHOICE -->|"✅ Supports"| NLB["NLB Layer 4<br/>Lower Latency<br/>Git Optimized"]
    CHOICE -->|"❌ No Support"| ALB["ALB Layer 7<br/>CANNOT USE"]

    NLB --> SUCCESS["✅ Our Choice<br/>Mandatory"]
    ALB --> BLOCKED["❌ Blocked"]

    classDef requirement fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#1e293b
    classDef chosen fill:#bbf7d0,stroke:#10b981,stroke-width:3px,color:#1e293b
    classDef rejected fill:#fee2e2,stroke:#ef4444,stroke-width:2px,stroke-dasharray:5 5,color:#dc2626

    class REQ requirement
    class NLB,SUCCESS chosen
    class ALB,BLOCKED rejected`
          }
        ]
      },
      links: [
        { id: 'l3', title: 'GitLab Dedicated Docs', url: 'https://docs.gitlab.com/administration/dedicated/', type: 'docs' }
      ],
      tags: ['architecture', 'design-decisions', 'nlb', 'geo'],
      evidenceCount: 0
    },
    {
       id: 'gitaly-component',
       title: 'Gitaly — Git RPC Service (Complete Reference)',
       subtitle: 'All GitLab git reads/writes flow through Gitaly via gRPC. Mission-critical.',
       level: 'strategic',
       topicId: 'core-components',
       source: 'Craig Miskell + GitLab Docs (docs.gitlab.com/administration/gitaly/) + Peer notes',
       date: 'Mar 2026',
       depth: 'deep',
       content: {
         overview: 'Gitaly is GitLab\'s Git RPC service — the single authoritative layer through which ALL GitLab code reads and writes Git data. Every git pull, push, clone, and branch list in GitLab ends up in Gitaly. It is present in every GitLab installation. Name origin: tribute to Git + town of Aly (zero inhabitants) — goal is to reduce disk operations to zero for most actions. Before Gitaly, GitLab used NFS for multi-node Git storage. NFS had serious performance and POSIX locking problems at scale — Gitaly replaced it with a purpose-built gRPC layer.',
         technicalDetails: [
           '**Protocol:** gRPC-based. All operations are Git-specific RPCs. Port 8075.',
           '**Language:** Written in Go (requires Go 1.24). Git dependency: 2.47.0+.',
           '**Clients (all via gRPC):** GitLab Rails (primary), GitLab Shell, GitLab Workhorse, Elasticsearch Indexer, Zoekt Indexer, GitLab Agent for Kubernetes (KAS).',
           '**Operation model:** Gitaly shells out to native git for some ops; others (listing branches) implemented natively in Go. Protobuf definitions in proto/ directory.',
           '**In Dedicated:** Sharded across EC2 VMs (NOT Praefect/cluster). Manual storage weights. Independent shards. NOT on K8s yet — massive stateful data, K8s wasn\'t mature when originally built. Hari is calculating resources for K8s migration (eliminates Ansible from Stage 3).',
           '**Disk requirements:** SSD mandatory. Only local storage supported — NFS and cloud-based filesystems are NOT supported. GitLab.com reference: P99 reads 500-1000/sec (peaks 3500/sec), writes ~500/sec (peaks 3000/sec), write IOPS peak 8000. Fleet: t2d-standard-32 with pd-ssd (advertised 60,000 IOPS max).',
           '**Scale thresholds:** Up to 1,000 users: default Linux package. Up to 2,000 users: specific Gitaly config. Over 2,000 active daily git write users: Gitaly Cluster (Praefect) recommended.',
           '**HA — Current (Praefect):** Client traffic routes through Praefect proxy layer. Replicates to multiple Gitaly nodes. State in PostgreSQL. RPO < 1 min. RTO < 10 sec. Failover: 10 consecutive failed health checks. Distributed reads across replicas.',
           '**HA — Future (Raft):** Replaces Praefect + its PostgreSQL dependency. Stricter consistency guarantees. In development, not yet production. Praefect = current supported path.',
           '**Observability:** Distributed tracing via LabKit / OpenTracing APIs (Jaeger via build tags). Continuous profiling via Stackdriver Profiler. Your 24-year observability background is directly applicable here.',
           '**Gitaly CLI (v17.4+):** gitaly command for admin tasks. Configure custom git hooks, validate config, verify API accessibility, run git commands for troubleshooting. sudo -u git -- /opt/gitlab/embedded/bin/gitaly --help',
           '**CRITICAL caution:** Never access Gitaly repos directly with a git client or any other tool. Gitaly has internal optimisations (info/refs advertisement cache) that rely on controlling access through gRPC. Bypassing = performance degradation, instability, data loss risk.',
           '**Backup caution:** When backing up repos with non-GitLab tools, writes MUST be prevented while copying. Praefect does NOT support snapshot backups — use official GitLab backup Rake tasks.',
           '**Praefect known issue:** PostReceiveHook race condition allows it to execute before writes replicated to all nodes, causing CI/CD pipeline failures (couldn\'t find remote ref). Retry the job or fetch sources stage.',
           '**Praefect known issue:** HPA auto-scaling can cause storage moves to fail silently. Fix: set minReplicas = maxReplicas before storage moves.',
         ],
         keyTakeaways: [
           'Gitaly = single gate for ALL git ops. Disruption = ALL git stops for affected shards.',
           'Dedicated uses sharded EC2 VMs (not Praefect). Simpler, more control, K8s migration in progress.',
           'SSD + local storage only. NFS/cloud filesystems not supported — ever.',
           'Praefect = current HA path. Raft = future (in development). Know both.',
           'Never bypass gRPC interface. No direct repo access on disk.',
           'Your observability background maps directly to Gitaly tracing/profiling — credibility area.',
           'K8s migration eliminates Ansible from Stage 3 — Hari owns this work.',
           'Gaps to fill: Which HA model in Dedicated? Runbooks for Gitaly degradation? Monitoring/alerting setup? Notable incidents (ask Brendan)? Concurrency limits in use? Raft timeline for Dedicated?'
         ],
         diagrams: [
           {
             title: 'Gitaly Client-Server Architecture (from docs.gitlab.com)',
             mermaid: `%%{init: {'theme':'base', 'themeVariables': {'fontSize':'14px'}}}%%
flowchart LR
    subgraph Clients["Gitaly Clients"]
        Rails["GitLab Rails<br/>(primary consumer)"]
        Workhorse["GitLab Workhorse"]
        Shell["GitLab Shell"]
        Zoekt["Zoekt Indexer"]
        ES["Elasticsearch Indexer"]
        KAS["Agent for K8s (KAS)"]
    end

    subgraph GitalyNode["Gitaly Server"]
        G["Gitaly Process<br/>Go + gRPC<br/>Port 8075"]
    end

    FS["Local SSD<br/>Filesystem"]
    ObjStore["Object Storage"]

    Rails -- gRPC --> G
    Workhorse -- gRPC --> G
    Shell -- gRPC --> G
    Zoekt -- gRPC --> G
    ES -- gRPC --> G
    KAS -- gRPC --> G

    G --> FS
    G -- TCP --> ObjStore

    classDef client fill:#e0e7ff,stroke:#6366f1,stroke-width:2px,color:#1e293b
    classDef server fill:#fecaca,stroke:#ef4444,stroke-width:3px,color:#1e293b
    classDef storage fill:#d1fae5,stroke:#059669,stroke-width:2px,color:#1e293b

    class Rails,Workhorse,Shell,Zoekt,ES,KAS client
    class G server
    class FS,ObjStore storage`
           },
           {
             title: 'Dedicated: Current — Sharded EC2 VMs (no Praefect)',
             mermaid: `%%{init: {'theme':'base', 'themeVariables': {'fontSize':'14px'}}}%%
graph TB
    USER["Git Operations<br/>pull / push / clone"] --> RAILS["GitLab Rails"]
    RAILS --> GRPC["gRPC Port 8075"]

    GRPC --> S1["Shard 1<br/>EC2 VM + SSD<br/>Repos: A–C"]
    GRPC --> S2["Shard 2<br/>EC2 VM + SSD<br/>Repos: D–F"]
    GRPC --> S3["Shard 3<br/>EC2 VM + SSD<br/>Repos: G–I"]

    S1 --> D1["Local SSD"]
    S2 --> D2["Local SSD"]
    S3 --> D3["Local SSD"]

    classDef user fill:#e0e7ff,stroke:#6366f1,stroke-width:2px,color:#1e293b
    classDef proto fill:#ddd6fe,stroke:#8b5cf6,stroke-width:3px,color:#1e293b
    classDef shard fill:#fecaca,stroke:#ef4444,stroke-width:2px,color:#1e293b
    classDef disk fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#1e293b

    class USER,RAILS user
    class GRPC proto
    class S1,S2,S3 shard
    class D1,D2,D3 disk`
           },
           {
             title: 'HA Option: Praefect Cluster Architecture',
             mermaid: `%%{init: {'theme':'base', 'themeVariables': {'fontSize':'13px'}}}%%
graph TB
    RAILS["GitLab Rails"] --> LB["Load Balancer"]
    LB --> P1["Praefect Node 1"]
    LB --> P2["Praefect Node 2"]
    LB --> P3["Praefect Node 3"]

    P1 & P2 & P3 --> PG["PostgreSQL<br/>(Cluster Metadata)"]

    P1 --> G1["Gitaly Node 1<br/>Primary"]
    P1 --> G2["Gitaly Node 2<br/>Replica"]
    P1 --> G3["Gitaly Node 3<br/>Replica"]

    G1 --> SSD1["Local SSD"]
    G2 --> SSD2["Local SSD"]
    G3 --> SSD3["Local SSD"]

    classDef proxy fill:#bae6fd,stroke:#0ea5e9,stroke-width:2px,color:#1e293b
    classDef db fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#1e293b
    classDef primary fill:#fecaca,stroke:#ef4444,stroke-width:3px,color:#1e293b
    classDef replica fill:#d1fae5,stroke:#059669,stroke-width:2px,color:#1e293b
    classDef disk fill:#e0e7ff,stroke:#6366f1,stroke-width:2px,color:#1e293b

    class P1,P2,P3 proxy
    class PG db
    class G1 primary
    class G2,G3 replica
    class SSD1,SSD2,SSD3 disk`
           },
           {
             title: 'Future: Kubernetes Migration (eliminates Ansible)',
             mermaid: `%%{init: {'theme':'base', 'themeVariables': {'fontSize':'14px'}}}%%
graph LR
    subgraph Now["Current (Stage 3 — Ansible)"]
        A1["Pre-TF"] --> A2["Ansible<br/>Gitaly VMs"]
        A2 --> A3["Helm<br/>Rails/Sidekiq"]
        A3 --> A4["Post-TF<br/>Observability"]
    end

    subgraph Future["Future (Stage 3 — All Helm)"]
        B1["Pre-TF"] --> B2["Helm<br/>ALL services<br/>incl. Gitaly"]
        B2 --> B3["Post-TF<br/>Observability"]
    end

    Now -. "K8s migration<br/>(Hari DRI)" .-> Future

    classDef current fill:#fecaca,stroke:#ef4444,stroke-width:2px,color:#1e293b
    classDef future fill:#d1fae5,stroke:#059669,stroke-width:2px,color:#1e293b
    classDef arrow fill:#ddd6fe,stroke:#8b5cf6,stroke-width:2px,color:#1e293b

    class A1,A2,A3,A4 current
    class B1,B2,B3 future`
           },
           {
             title: 'Praefect vs Raft — HA Evolution',
             mermaid: `%%{init: {'theme':'base', 'themeVariables': {'fontSize':'14px'}}}%%
graph LR
    subgraph Praefect["Praefect (Current — Production)"]
        direction TB
        PR["Praefect Proxy<br/>+ Load Balancer"]
        DB["PostgreSQL<br/>Metadata Store"]
        G1P["Gitaly Primary"]
        G2P["Gitaly Replica 1"]
        G3P["Gitaly Replica 2"]
        PR --> DB
        PR --> G1P
        PR --> G2P
        PR --> G3P
    end

    subgraph Raft["Raft (Future — In Development)"]
        direction TB
        R1["Gitaly Node 1<br/>(Leader)"]
        R2["Gitaly Node 2<br/>(Follower)"]
        R3["Gitaly Node 3<br/>(Follower)"]
        R1 <-.-> R2
        R2 <-.-> R3
        R1 <-.-> R3
    end

    Praefect -. "Replaces<br/>PostgreSQL dependency<br/>Stricter consistency" .-> Raft

    classDef current fill:#bae6fd,stroke:#0ea5e9,stroke-width:2px,color:#1e293b
    classDef future fill:#d1fae5,stroke:#059669,stroke-width:2px,color:#1e293b
    classDef db fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#1e293b

    class PR current
    class DB db
    class G1P,G2P,G3P current
    class R1,R2,R3 future`
           }
         ]
       },
       links: [
         {
           id: 'gitaly-docs-main',
           title: 'Gitaly — Official GitLab Docs',
           url: 'https://docs.gitlab.com/administration/gitaly/',
           type: 'docs',
           description: 'Primary reference. Architecture, disk requirements, clients, CLI.'
         },
         {
           id: 'gitaly-praefect-docs',
           title: 'Gitaly Cluster (Praefect) — Official Docs',
           url: 'https://docs.gitlab.com/administration/gitaly/praefect/',
           type: 'docs',
           description: 'HA architecture, RPO/RTO, strong consistency, distributed reads, known issues.'
         },
         {
           id: 'gitaly-concurrency-docs',
           title: 'Gitaly Concurrency Limiting',
           url: 'https://docs.gitlab.com/administration/gitaly/concurrency_limiting/',
           type: 'docs',
           description: 'Controls for expensive git operations. Relevant for large monorepos.'
         },
         {
           id: 'gitaly-pack-objects',
           title: 'Pack-Objects Cache',
           url: 'https://docs.gitlab.com/administration/gitaly/configure_gitaly/#pack-objects-cache',
           type: 'docs',
           description: 'Performance optimisation for large clone traffic. Worth understanding for Dedicated.'
         },
         {
           id: 'gitaly-repo',
           title: 'Gitaly Source Repository',
           url: 'https://gitlab.com/gitlab-org/gitaly',
           type: 'gitlab',
           description: 'Go source. proto/ dir has all RPC definitions. Good for deep understanding.'
         },
         {
           id: 'gitaly-raft-epic',
           title: 'Raft Replication Epic',
           url: 'https://gitlab.com/groups/gitlab-org/-/epics/8903',
           type: 'gitlab',
           description: 'Future HA architecture replacing Praefect. Track progress here.'
         }
       ],
       tags: ['gitaly', 'grpc', 'git-storage', 'praefect', 'raft', 'sharding', 'ha', 'ssd', 'kubernetes-migration', 'observability', 'dedicated', 'critical'],
       evidenceCount: 4
     },
     {
       id: 'sidekiq-component',
       title: 'Sidekiq — Background Job Processing (Complete Reference)',
       subtitle: 'Ruby async engine processing all GitLab background work. Queue saturation = user-visible delays.',
       level: 'strategic',
       topicId: 'core-components',
       source: 'Craig Miskell + Corey Cross + GitLab Docs (docs.gitlab.com/administration/sidekiq/)',
       date: 'Mar 2026',
       depth: 'deep',
       content: {
         overview: 'Sidekiq is GitLab\'s background job processing engine — a third-party open-source Ruby framework (by Mike Perham). Every async operation in GitLab goes through Sidekiq: emails, webhooks, CI/CD pipelines, user permission refreshes, offboarding, repository operations, to-dos, notifications, imports, exports. Job delays are directly user-visible. Sidekiq connects to three critical dependencies: Redis (job queue storage), PostgreSQL (job metadata + results), and Gitaly (for any git-related background work). Craig: "Not all jobs are equal — email is not urgent, offboarding goes in the high queue." Corey: previous alert rate "pages all day" vs team target of ~2/day — queue saturation and automation gaps are live operational challenges.',
         technicalDetails: [
           '**Language/runtime:** Ruby. Third-party open source (github.com/mperham/sidekiq). Runs inside Rails environment.',
           '**Dependencies:** Redis (queue storage — each thread requires one Redis connection), PostgreSQL (job data), Gitaly (git operations).',
           '**Single-process default:** Sidekiq starts ONE worker process by default, using a single CPU core. Scale by adding processes.',
           '**Concurrency (threads):** Each process runs multiple threads. Default = number of queues + 1 spare, capped at 50. Threads share one Ruby process / one CPU core. Useful because most jobs wait on external I/O (DB queries, HTTP, git). Typical range: 15–25 threads for non-specialised deployments. CPU-bound: as low as 5. Set explicitly via sidekiq[\'concurrency\'] = 20 (GitLab 16.9+).',
           '**Multiple processes:** Use sidekiq[\'queue_groups\'] array. Each array entry = one Sidekiq process. Number of processes should NOT exceed CPU cores dedicated to Sidekiq. Example: [\'*\'] * 4 = 4 processes all listening to all queues.',
           '**Queue routing rules (GitLab 15.4+):** Ordered array of [query, queue] pairs. Route by urgency, feature_category, resource_boundary, has_external_dependencies, tags. First matching rule wins. Example: high urgency non-CPU jobs → high-urgency queue, throttled DB/Gitaly/search jobs → throttled queue.',
           '**Urgency levels:** high (user-facing, fast SLA — e.g. authorized_projects permission refresh), low (background, tolerant of delay), throttled (rate-limited, e.g. imports).',
           '**Resource boundaries:** cpu-bound (e.g. ProjectExportWorker — loads all data into memory), memory-bound, unknown. CPU-bound jobs benefit from lower concurrency.',
           '**Mailer jobs special case:** Cannot be routed by routing rules. Always go to the mailers queue. Always ensure at least one process listens to mailers (typically alongside default queue).',
           '**In Dedicated:** No service mesh (simpler than GitLab.com). Separate queues for different CPU needs. Corey was being paged repeatedly due to queue saturation — automation gaps are known. Ask Corey for current state.',
           '**Metrics server:** sidekiq[\'metrics_enabled\'] = true. Default port 8082. Exposes /metrics for Prometheus. HTTPS available (GitLab 15.2+). Directly relevant for your observability work.',
           '**Health check server:** sidekiq[\'health_checks_enabled\'] = true. Default port 8092. For health probe integration.',
           '**Database connection impact:** More processes + higher concurrency = more PostgreSQL connections. Check max_connections setting before scaling. Each thread = one Redis connection also.',
           '**sidekiq-cluster:** The process manager that starts and supervises multiple Sidekiq processes. Forwards signals to children. If it crashes or receives SIGKILL, children self-terminate after a few seconds. Should be managed by a supervisor (runit in Linux packages). If a child dies, sidekiq-cluster terminates all remaining children and exits — supervisor must restart.',
           '**External Sidekiq node:** Can run Sidekiq on a separate instance. Requires TCP access to PostgreSQL, Redis, and Gitaly (all default to UNIX sockets — must explicitly open TCP). Port 8075 for Gitaly.',
           '**Routing rules migration caution:** When changing routing rules, follow the Sidekiq job migration guide to avoid silently losing jobs from long queues.',
         ],
         keyTakeaways: [
           'Sidekiq = all async GitLab work. Degradation = user-visible delays across pipelines, permissions, notifications.',
           'Dedicated uses no service mesh — simpler than .com but fewer isolation boundaries.',
           'Queue saturation is a live ops challenge (Corey alert fatigue). Automation = opportunity for you.',
           'Scale by adding processes (one per CPU core). Threads handle I/O concurrency within each process.',
           'Routing rules (GitLab 15.4+) allow fine-grained queue separation — used on GitLab.com, worth understanding for Dedicated.',
           'Always ensure mailers queue is covered — it cannot be routed.',
           'Metrics port 8082, health port 8092 — know these for observability/incident work.',
           'Redis connections = one per thread. Scaling threads has Redis cost. DB connections too.',
           'Gaps to fill: How many Sidekiq processes/threads run in Dedicated? Are routing rules used? What does queue saturation look like in monitoring? What are the current on-call triggers? Ask Corey for runbook context.'
         ],
         diagrams: [
           {
             title: 'Sidekiq Architecture — Dependencies and Data Flow',
             mermaid: `%%{init: {'theme':'base', 'themeVariables': {'fontSize':'14px'}}}%%
flowchart LR
    subgraph GitLab["GitLab Application"]
        RAILS["Rails App<br/>(enqueues jobs)"]
        SHELL["GitLab Shell"]
    end

    subgraph Sidekiq["Sidekiq Node"]
        SC["sidekiq-cluster<br/>(supervisor)"]
        P1["Process 1<br/>25 threads"]
        P2["Process 2<br/>25 threads"]
        P3["Process 3<br/>25 threads"]
        SC --> P1
        SC --> P2
        SC --> P3
    end

    REDIS[("Redis<br/>(job queue)")]
    PG[("PostgreSQL<br/>(job data)")]
    GITALY["Gitaly<br/>(git ops)"]

    RAILS -- enqueue --> REDIS
    SHELL -- enqueue --> REDIS

    P1 & P2 & P3 -- dequeue --> REDIS
    P1 & P2 & P3 -- read/write --> PG
    P1 & P2 & P3 -- gRPC 8075 --> GITALY

    classDef app fill:#e0e7ff,stroke:#6366f1,stroke-width:2px,color:#1e293b
    classDef sidekiq fill:#fecaca,stroke:#ef4444,stroke-width:2px,color:#1e293b
    classDef mgr fill:#fed7aa,stroke:#f97316,stroke-width:3px,color:#1e293b
    classDef store fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#1e293b
    classDef git fill:#d1fae5,stroke:#059669,stroke-width:2px,color:#1e293b

    class RAILS,SHELL app
    class SC mgr
    class P1,P2,P3 sidekiq
    class REDIS,PG store
    class GITALY git`
           },
           {
             title: 'Urgency-Based Priority Queue Model',
             mermaid: `%%{init: {'theme':'base', 'themeVariables': {'fontSize':'14px'}}}%%
graph LR
    ENQUEUE["Job Enqueued<br/>by Rails"] --> ROUTER{"Routing Rule<br/>Match"}

    ROUTER --> HIGH["High Urgency<br/>— permission refresh<br/>— offboarding<br/>— security events"]
    ROUTER --> LOW["Low Urgency<br/>— repository ops<br/>— notifications<br/>— to-dos"]
    ROUTER --> THROTTLED["Throttled<br/>— imports/exports<br/>— DB/Gitaly ops<br/>— search indexing"]
    ROUTER --> NETWORK["Network-Intensive<br/>— webhooks<br/>— external deps<br/>— hooks"]
    ROUTER --> MAILER["mailers<br/>(always fixed —<br/>cannot be routed)"]

    classDef router fill:#ddd6fe,stroke:#8b5cf6,stroke-width:3px,color:#1e293b
    classDef high fill:#fecaca,stroke:#ef4444,stroke-width:3px,color:#1e293b
    classDef low fill:#d1fae5,stroke:#059669,stroke-width:2px,color:#1e293b
    classDef throttled fill:#bae6fd,stroke:#0ea5e9,stroke-width:2px,color:#1e293b
    classDef network fill:#fed7aa,stroke:#f97316,stroke-width:2px,color:#1e293b
    classDef mail fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#1e293b

    class ROUTER router
    class HIGH high
    class LOW low
    class THROTTLED throttled
    class NETWORK network
    class MAILER mail`
           },
           {
             title: 'Processes vs Threads — Scaling Model',
             mermaid: `%%{init: {'theme':'base', 'themeVariables': {'fontSize':'13px'}}}%%
graph TB
    CPU["N CPU Cores<br/>(dedicated to Sidekiq)"]

    CPU --> PROC["N Sidekiq Processes<br/>(1 per core max)<br/>via queue_groups = ['*'] * N"]

    subgraph Process["Each Process"]
        T1["Thread 1"] 
        T2["Thread 2"]
        TN["Thread N<br/>(up to 50 default,<br/>15-25 typical)"]
        T1 & T2 & TN --> WAIT["Waiting on:<br/>DB query / HTTP / Git"]
    end

    PROC --> Process

    subgraph Costs["Per-Thread Cost"]
        RC["1 Redis connection"]
        DC["~1 DB connection"]
    end

    Process --> Costs

    classDef cpu fill:#e0e7ff,stroke:#6366f1,stroke-width:3px,color:#1e293b
    classDef proc fill:#fecaca,stroke:#ef4444,stroke-width:2px,color:#1e293b
    classDef thread fill:#d1fae5,stroke:#059669,stroke-width:2px,color:#1e293b
    classDef cost fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#1e293b

    class CPU cpu
    class PROC proc
    class T1,T2,TN thread
    class RC,DC cost`
           },
           {
             title: 'Routing Rules — GitLab 15.4+ Configuration Pattern',
             mermaid: `%%{init: {'theme':'base', 'themeVariables': {'fontSize':'13px'}}}%%
graph LR
    subgraph Rules["Routing Rules (ordered — first match wins)"]
        R1["resource_boundary!=cpu<br/>&urgency=high<br/>→ high-urgency"]
        R2["feature_category=database,<br/>gitaly,global_search<br/>&urgency=throttled<br/>→ throttled"]
        R3["has_external_dependencies=true<br/>|feature_category=hooks<br/>→ network-intensive"]
        R4["* → default"]
    end

    subgraph Processes["Sidekiq Processes (queue_groups)"]
        QH1["Process 1<br/>high-urgency"]
        QH2["Process 2<br/>high-urgency"]
        QT["Process 3<br/>throttled + network-intensive"]
        QD["Process 4<br/>default + mailers"]
    end

    R1 --> QH1
    R1 --> QH2
    R2 & R3 --> QT
    R4 --> QD

    classDef rule fill:#ddd6fe,stroke:#8b5cf6,stroke-width:2px,color:#1e293b
    classDef proc fill:#fecaca,stroke:#ef4444,stroke-width:2px,color:#1e293b

    class R1,R2,R3,R4 rule
    class QH1,QH2,QT,QD proc`
           },
           {
             title: 'Observability Ports — Metrics and Health Checks',
             mermaid: `%%{init: {'theme':'base', 'themeVariables': {'fontSize':'14px'}}}%%
graph LR
    SQ["Sidekiq Process"]

    SQ --> M["Metrics Server<br/>localhost:8082/metrics<br/>Prometheus scrape target<br/>(enable: metrics_enabled=true)"]
    SQ --> H["Health Check Server<br/>localhost:8092<br/>Liveness / Readiness probes<br/>(enable: health_checks_enabled=true)"]

    M --> PROM["Prometheus"]
    H --> K8S["K8s / Load Balancer<br/>Health Probes"]

    PROM --> GRAF["Grafana<br/>Dashboards"]

    classDef sidekiq fill:#fecaca,stroke:#ef4444,stroke-width:3px,color:#1e293b
    classDef port fill:#bae6fd,stroke:#0ea5e9,stroke-width:2px,color:#1e293b
    classDef obs fill:#d1fae5,stroke:#059669,stroke-width:2px,color:#1e293b

    class SQ sidekiq
    class M,H port
    class PROM,GRAF,K8S obs`
           }
         ]
       },
       links: [
         {
           id: 'sidekiq-admin-main',
           title: 'Configure External Sidekiq — Official Docs',
           url: 'https://docs.gitlab.com/administration/sidekiq/',
           type: 'docs',
           description: 'External instance setup, TCP config, metrics server, health checks, LDAP sync.'
         },
         {
           id: 'sidekiq-multiple-processes',
           title: 'Run Multiple Sidekiq Processes',
           url: 'https://docs.gitlab.com/administration/sidekiq/extra_sidekiq_processes/',
           type: 'docs',
           description: 'queue_groups, concurrency, thread counts, database connection planning.'
         },
         {
           id: 'sidekiq-routing-rules',
           title: 'Processing Specific Job Classes (Routing Rules)',
           url: 'https://docs.gitlab.com/administration/sidekiq/processing_specific_job_classes/',
           type: 'docs',
           description: 'Route by urgency, feature_category, resource_boundary. Used on GitLab.com.'
         },
         {
           id: 'sidekiq-health-check',
           title: 'Sidekiq Health Checks',
           url: 'https://docs.gitlab.com/administration/sidekiq/sidekiq_health_check/',
           type: 'docs',
           description: 'Health check endpoint configuration and response format.'
         },
         {
           id: 'sidekiq-troubleshooting',
           title: 'Sidekiq Troubleshooting Guide',
           url: 'https://docs.gitlab.com/administration/sidekiq/sidekiq_troubleshooting/',
           type: 'docs',
           description: 'Admin troubleshooting. Relevant for on-call scenarios.'
         },
         {
           id: 'sidekiq-survival-guide',
           title: 'Sidekiq Survival Guide for SREs',
           url: 'https://gitlab.com/gitlab-com/runbooks/-/blob/master/docs/sidekiq/sidekiq-survival-guide-for-sres.md',
           type: 'docs',
           description: 'GitLab.com runbook. Operational patterns, saturation handling. Good reference even for Dedicated.'
         },
         {
           id: 'sidekiq-all-queues',
           title: 'All Sidekiq Job Classes (all_queues.yml)',
           url: 'https://gitlab.com/gitlab-org/gitlab/-/blob/master/app/workers/all_queues.yml',
           type: 'gitlab',
           description: 'Complete list of all Sidekiq workers and their queue names, urgency, and feature categories.'
         }
       ],
       tags: ['sidekiq', 'ruby', 'async', 'background-jobs', 'redis', 'queues', 'routing-rules', 'concurrency', 'observability', 'dedicated', 'on-call'],
       evidenceCount: 2
     },
    {
      id: 'get-toolkit',
      title: 'GitLab Environment Toolkit (GET)',
      subtitle: 'Ansible deployment wrapped by Instrumentor',
      level: 'tactical',
      topicId: 'core-components',
      source: 'Craig Miskell',
      date: 'Jan 28, 2026',
      depth: 'building',
      content: {
        overview: 'GET is Ansible-based automation wrapped by Instrumentor Stage 3. Can deploy complete GitLab on VMs.',
        technicalDetails: [
          '**What:** Craig: "GET deploys whole GitLab on VM. We run on cloudnative, runs on K8."',
          '**Stage 3:** Built around "GET/Ansible stage to configure VM and deploy helm charts."',
          '**TF Flow:** "TF before and after Ansible. Pre: SAML secrets. Post: O11y."',
          '**Custom Exporters:** "We wrote custom exporters for Prometheus" - in post-Ansible TF.'
        ],
        keyTakeaways: [
          'GET wraps Ansible for GitLab deployment',
          'Stage 3: Pre-TF → GET/Ansible → Helm → Post-TF',
          'Custom Prometheus exporters for Dedicated',
          'Simplifies when Gitaly on K8s'
        ],
        diagrams: [
          {
            title: 'GET in Stage 3 Flow',
            mermaid: `%%{init: {'theme':'base'}}%%
graph LR
    PRE["Pre-Ansible TF<br/>SAML Secrets"] --> GET["GET/Ansible<br/>Configure VMs<br/>Gitaly"]
    GET --> HELM["Helm<br/>K8s Apps"]
    HELM --> POST["Post-Ansible TF<br/>Prometheus<br/>Custom Exporters"]

    classDef pre fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#1e293b
    classDef ansible fill:#fecaca,stroke:#ef4444,stroke-width:3px,color:#1e293b
    classDef k8s fill:#bbf7d0,stroke:#10b981,stroke-width:2px,color:#1e293b
    classDef post fill:#ddd6fe,stroke:#8b5cf6,stroke-width:2px,color:#1e293b

    class PRE pre
    class GET ansible
    class HELM k8s
    class POST post`
          }
        ]
      },
      links: [
        { id: 'get1', title: 'GitLab Environment Toolkit', url: 'https://gitlab.com/gitlab-org/gitlab-environment-toolkit', type: 'gitlab' }
      ],
      tags: ['get', 'ansible', 'deployment', 'helm'],
      evidenceCount: 0
    },
    {
      id: 'brendan-sessions',
      title: 'Brendan\'s 4 Deep-Dive Sessions',
      subtitle: 'Complete platform learning (4 × 45-50 min)',
      level: 'tactical',
      topicId: 'core-components',
      source: 'Brendan McKitrick',
      date: 'Sep-Oct 2025',
      depth: 'deep',
      content: {
        overview: '4 comprehensive recorded sessions covering foundations through deep architecture. Shared with Chuck for accelerated onboarding.',
        technicalDetails: [
          '**Part 1 (Sep 10):** Foundations - Project structure, EA products, sandbox',
          '**Part 2 (Sep 19):** Platform Stack - Amp, Instrumentor, Tenctl, Switchboard',
          '**Part 3 (Sep 22):** Operations - Facilitator, capacity, on-call, KTLO',
          '**Part 4 (Oct 7):** Deep Architecture - Gitaly, Sidekiq, Network - MOST TECHNICAL'
        ],
        keyTakeaways: [
          'Complete platform knowledge progression',
          'Recordings enable team knowledge sharing',
          'Part 4 critical for incident troubleshooting',
          'Senior manager knowledge transfer approach'
        ],
        diagrams: [
          {
            title: 'Learning Progression',
            mermaid: `%%{init: {'theme':'base'}}%%
graph LR
    P1["Part 1<br/>Foundations<br/>Sep 10"] --> P2["Part 2<br/>Platform<br/>Sep 19"]
    P2 --> P3["Part 3<br/>Operations<br/>Sep 22"]
    P3 --> P4["Part 4<br/>Deep Arch<br/>Oct 7<br/>⚡ MOST TECHNICAL"]

    P1 -.->|Shared| CHUCK["Chuck<br/>Onboarding"]
    P2 -.-> CHUCK
    P3 -.-> CHUCK
    P4 -.-> CHUCK

    classDef session fill:#e0e7ff,stroke:#6366f1,stroke-width:2px,color:#1e293b
    classDef advanced fill:#fecaca,stroke:#ef4444,stroke-width:4px,color:#1e293b
    classDef benefit fill:#bbf7d0,stroke:#10b981,stroke-width:2px,color:#1e293b

    class P1,P2,P3 session
    class P4 advanced
    class CHUCK benefit`
          }
        ]
      },
      links: [
        { id: 'v1', title: 'Part 1: Foundations', url: 'https://www.youtube.com/watch?v=3RLHTeJXr2Y', type: 'video' },
        { id: 'v2', title: 'Part 2: Platform Stack', url: 'https://www.youtube.com/live/mUvXwYzQ2Ec', type: 'video' },
        { id: 'v3', title: 'Part 3: Operations', url: 'https://www.youtube.com/live/0QBnfnHF1OU', type: 'video' },
        { id: 'v4', title: 'Part 4: Deep Architecture', url: 'https://www.youtube.com/live/j9d0KBvyraQ', type: 'video', description: 'MOST TECHNICAL' }
      ],
      tags: ['brendan-sessions', 'learning', 'video'],
      evidenceCount: 4
    },
    {
      id: 'sso-architecture',
      title: 'SSO Architecture - Proxy Layer',
      subtitle: 'Okta for Grafana/OpenSearch/AWS',
      level: 'strategic',
      topicId: 'security-integration',
      source: 'Craig + Team',
      date: 'Sep-Dec 2025',
      depth: 'building',
      content: {
        overview: 'SSO for Grafana, OpenSearch, AWS. Strategic: proxy layer vs direct Okta to avoid per-tenant IT dependency.',
        technicalDetails: [
          '**Problem:** Per-tenant Okta needs manual IT. Not scalable. Bottleneck.',
          '**Solution:** Craig: "Maybe something in between (layer we integrate with Okta once per environment)."',
          '**Scope:** Grafana (metrics), OpenSearch (logs), AWS. Future: ClickHouse, AI Gateway.',
          '**Implementation:** POC → Blueprint → Implementation. Corey (Grafana), Hari (OpenSearch).'
        ],
        keyTakeaways: [
          'Proxy scales - avoids IT bottleneck per tenant',
          'Strategic decision impacts Support workflows',
          'POC → Blueprint → Implementation pattern',
          'AWS SSO separate (Craig owned)'
        ],
        diagrams: [
          {
            title: 'Proxy Layer Architecture',
            mermaid: `%%{init: {'theme':'base'}}%%
graph LR
    OKTA["Okta<br/>Corp IdP"] -->|One-Time| PROXY["Proxy<br/>Automated"]
    PROXY --> GRAF["Grafana<br/>Metrics"]
    PROXY --> OS["OpenSearch<br/>Logs"]
    PROXY --> AWS["AWS<br/>Console"]

    classDef idp fill:#e0e7ff,stroke:#6366f1,stroke-width:3px,color:#1e293b
    classDef proxy fill:#fef3c7,stroke:#f59e0b,stroke-width:4px,color:#1e293b
    classDef service fill:#bfdbfe,stroke:#3b82f6,stroke-width:2px,color:#1e293b

    class OKTA idp
    class PROXY proxy
    class GRAF,OS,AWS service`
          },
          {
            title: 'Scalability Comparison',
            mermaid: `%%{init: {'theme':'base'}}%%
graph TB
    subgraph Good["✅ Proxy - Scalable"]
        ONE["One-Time<br/>Okta Setup"] --> AUTO["Automated<br/>Per-Tenant"]
    end

    subgraph Bad["❌ Direct - Bottleneck"]
        MANY["Manual IT<br/>Every Tenant"] --> SLOW["Slow<br/>Not Scalable"]
    end

    classDef chosen fill:#bbf7d0,stroke:#10b981,stroke-width:3px,color:#1e293b
    classDef avoid fill:#fee2e2,stroke:#ef4444,stroke-width:2px,stroke-dasharray:5 5,color:#dc2626

    class Good,ONE,AUTO chosen
    class Bad,MANY,SLOW avoid`
          }
        ]
      },
      links: [
        { id: 'sso1', title: 'SSO Phase 1 Epic', url: 'https://gitlab.com/groups/gitlab-com/gl-infra/gitlab-dedicated/-/epics/754', type: 'gitlab' },
        { id: 'sso2', title: 'AWS SSO Epic', url: 'https://gitlab.com/groups/gitlab-com/gl-infra/gitlab-dedicated/-/epics/768', type: 'gitlab' }
      ],
      tags: ['sso', 'okta', 'grafana', 'opensearch', 'proxy'],
      evidenceCount: 1
    },
    {
      id: 'observability-stack',
      title: 'Observability Stack - Signature Opportunity',
      subtitle: 'Hari\'s analysis + your 24-year expertise',
      level: 'strategic',
      topicId: 'operational-patterns',
      source: 'Hari + You',
      date: 'Oct 2025',
      depth: 'deep',
      content: {
        overview: 'Hari identified fragmentation. Your 24-year observability expertise + Hari\'s analysis = signature technical contribution. Craig\'s Q4 corrective action provides sponsorship.',
        technicalDetails: [
          '**Current:** Prometheus → Grafana. Fluentd → OpenSearch. ClickHouse. Independent fragmented.',
          '**Problem 1:** No single pane. Engineers context-switch during debugging. Charity Majors cognitive load.',
          '**Problem 2:** Metadata inconsistency (duration_s vs duration_ms). Hard correlation.',
          '**Problem 3:** No distributed tracing. No continuous profiling. Limited visibility.',
          '**Opportunity:** Craig Q4 action + your Splunk/Grafana/New Relic expertise = POC for tracing (Jaeger/Tempo) and profiling (Pyroscope).'
        ],
        keyTakeaways: [
          'Hari identified - you have 24yr expertise to solve',
          'Distributed tracing + profiling = clear gaps',
          'THIS is YOUR signature win for Feb 2026 review',
          'Craig\'s Q4 action = executive sponsorship'
        ],
        diagrams: [
          {
            title: 'Current: Fragmented Stack',
            mermaid: `%%{init: {'theme':'base'}}%%
graph TB
    DEBUG["Debugging<br/>Incident"] --> SWITCH{Context<br/>Switch}
    SWITCH --> PROM["Prometheus<br/>PromQL"]
    SWITCH --> OS["OpenSearch<br/>Lucene"]
    SWITCH --> CH["ClickHouse<br/>SQL"]

    PROM -.->|No Correlation| OS
    OS -.->|No Correlation| CH

    classDef problem fill:#fecaca,stroke:#ef4444,stroke-width:3px,color:#1e293b
    classDef system fill:#bfdbfe,stroke:#3b82f6,stroke-width:2px,color:#1e293b

    class SWITCH problem
    class PROM,OS,CH system`
          },
          {
            title: 'Future: Unified (YOUR Opportunity!)',
            mermaid: `%%{init: {'theme':'base'}}%%
graph TB
    REQ["Single<br/>Request"] --> TRACE["Distributed Tracing<br/>Jaeger/Tempo<br/>Follow Through Stack"]
    REQ --> PROF["Continuous Profiling<br/>Pyroscope<br/>Code Bottlenecks"]
    REQ --> META["Metadata<br/>Standardization<br/>Unified IDs"]

    TRACE --> UNIFIED["🟢 Single Pane<br/>Faster Debug<br/>Lower Cognitive Load"]
    PROF --> UNIFIED
    META --> UNIFIED

    HARI["Hari:<br/>Identified"] -.-> TRACE
    YOU["You:<br/>24yr Expert"] -.-> PROF
    CRAIG["Craig:<br/>Q4 Action"] -.-> META

    classDef solution fill:#bbf7d0,stroke:#10b981,stroke-width:4px,color:#1e293b
    classDef capability fill:#c7d2fe,stroke:#6366f1,stroke-width:3px,color:#1e293b
    classDef contributor fill:#fef3c7,stroke:#f59e0b,stroke-width:2px,color:#1e293b

    class UNIFIED solution
    class TRACE,PROF,META capability
    class HARI,YOU,CRAIG contributor`
          }
        ]
      },
      links: [],
      tags: ['observability', 'prometheus', 'grafana', 'hari-analysis', 'signature-win'],
      evidenceCount: 0
    }
  ];

  const scrollToItem = (itemId: string) => {
    contentRefs.current[itemId]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleExpand = (itemId: string) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) newSet.delete(itemId);
      else newSet.add(itemId);
      return newSet;
    });
  };

  const openAddLinkModal = (itemId: string) => {
    setLinkModalItemId(itemId);
    setShowAddLinkModal(true);
  };

  const closeAddLinkModal = () => {
    setShowAddLinkModal(false);
    setLinkModalItemId(null);
    setNewLink({ title: '', url: '', type: 'gitlab', description: '' });
  };

  const handleAddLink = () => {
    toast.success('Link saved!');
    closeAddLinkModal();
  };

  const filteredItems = learningItems.filter(item => {
    const matchesTopic = selectedTopic === 'all' || item.topicId === selectedTopic;
    const matchesSearch = searchQuery === '' ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTopic && matchesSearch;
  });

  const getTopicCount = (topicId: string) => {
    if (topicId === 'all') return learningItems.length;
    return learningItems.filter(item => item.topicId === topicId).length;
  };

  // Compass color system
  const textPrimary = isDark ? 'text-slate-100' : 'text-slate-900';
  const textSecondary = isDark ? 'text-slate-300' : 'text-slate-700';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-600';
  const bgPrimary = isDark ? 'bg-slate-900' : 'bg-slate-50';
  const bgSecondary = isDark ? 'bg-slate-800' : 'bg-white';
  const bgTertiary = isDark ? 'bg-slate-700' : 'bg-slate-100';
  const borderPrimary = isDark ? 'border-slate-700' : 'border-slate-200';
  const borderSecondary = isDark ? 'border-slate-600' : 'border-slate-300';

  return (
    <div className="flex flex-col gap-3 min-h-full">
      <div className="flex flex-1 min-h-0 overflow-hidden rounded-xl border" style={{ minHeight: '600px' }}>

        {/* SIDEBAR with Compass colors */}
        <div className={`w-56 ${bgSecondary} border-r ${borderPrimary} flex flex-col overflow-y-auto flex-shrink-0`}>

          <div className={`px-4 py-3 border-b ${borderPrimary}`}>
            <h2 className={`text-sm font-bold ${textPrimary}`}>🏗️ Platform Knowledge</h2>
            <p className={`text-xs ${textMuted}`}>Technical depth library</p>
          </div>

          <div className={`px-3 py-2 border-b ${borderPrimary}`}>
            <div className="flex gap-2">
              <div className={`flex-1 text-center p-2 rounded-lg ${bgTertiary}`}>
                <div className="text-base font-bold" style={{ color: getVibrantColor(categoryColors.technical, isVibrantMode) }}>
                  {learningItems.length}
                </div>
                <div className={`text-xs ${textMuted}`}>Items</div>
              </div>
              <div className={`flex-1 text-center p-2 rounded-lg ${bgTertiary}`}>
                <div className="text-base font-bold" style={{ color: getVibrantColor(categoryColors.strategic, isVibrantMode) }}>
                  17+
                </div>
                <div className={`text-xs ${textMuted}`}>Diagrams</div>
              </div>
            </div>
          </div>

          <div className="flex-1 p-4">
            <div className="space-y-2">
              {topics.map(topic => {
                const isActive = selectedTopic === topic.id;
                const topicColor = getVibrantColor(categoryColors[topic.categoryColor], isVibrantMode);

                return (
                  <button
                    key={topic.id}
                    onClick={() => {
                      setSelectedTopic(topic.id);
                      if (topic.id !== 'all') {
                        const firstItem = learningItems.find(item => item.topicId === topic.id);
                        if (firstItem) scrollToItem(firstItem.id);
                      }
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg transition-all ${isActive
                      ? 'shadow-lg'
                      : isDark ? 'hover:bg-slate-700/50' : 'hover:bg-slate-200'
                      }`}
                    style={{
                      backgroundColor: isActive ? topicColor : isDark ? '#334155' : '#f1f5f9',
                      color: isActive ? '#ffffff' : isDark ? '#cbd5e1' : '#475569'
                    }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{topic.emoji}</span>
                        <span className="font-semibold text-sm">{topic.name}</span>
                      </div>
                      <span className={`text-xs font-bold px-2 py-1 rounded ${isActive ? 'bg-white/20' : isDark ? 'bg-slate-600' : 'bg-slate-200'
                        }`}>
                        {getTopicCount(topic.id)}
                      </span>
                    </div>
                    <p className={`text-xs ${isActive ? 'text-white/80' : textMuted}`}>
                      {topic.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* MAIN CONTENT with Compass standards */}
        <div className="flex-1 flex flex-col overflow-hidden">

          <div className={`${bgSecondary} border-b ${borderPrimary} px-4 py-3`}>
            <div className="flex items-center gap-2">
              <div className="flex-1 relative">
                <Search className={`absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${textMuted}`} />
                <input
                  type="text"
                  placeholder="Search technical knowledge..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={`w-full pl-8 pr-3 py-1.5 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100 placeholder-slate-400' : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'} focus:outline-none`}
                  style={{ borderColor: searchQuery ? getVibrantColor(categoryColors.technical, isVibrantMode) : undefined }}
                />
              </div>
              <button onClick={() => toast.info('Manual add coming soon!')} className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1">
                <Plus className="w-3 h-3" /> Add
              </button>
            </div>
            <div className={`mt-1 text-xs ${textMuted}`}>
              {filteredItems.length} of {learningItems.length} items
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <div className="max-w-5xl mx-auto space-y-3">

              {filteredItems.map(item => {
                const isExpanded = expandedItems.has(item.id);
                const topic = topics.find(t => t.id === item.topicId);
                const topicColor = topic ? getVibrantColor(categoryColors[topic.categoryColor], isVibrantMode) : getVibrantColor(categoryColors.technical, isVibrantMode);

                return (
                  <UnifiedCard key={item.id} variant="elevated">
                    <div
                      ref={el => { contentRefs.current[item.id] = el; }}
                    >
                      <div
                        className="p-4 cursor-pointer"
                        onClick={() => toggleExpand(item.id)}
                        style={{
                          background: isDark
                            ? `linear-gradient(135deg, ${topicColor}15 0%, ${topicColor}05 100%)`
                            : `linear-gradient(135deg, ${topicColor}10 0%, ${topicColor}03 100%)`,
                          borderBottom: isExpanded ? `2px solid ${topicColor}` : 'none'
                        }}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className={`text-base font-bold ${textPrimary}`}>{item.title}</h3>
                              {isExpanded ? (
                                <ChevronUp className="w-6 h-6" style={{ color: topicColor }} />
                              ) : (
                                <ChevronDown className={`w-6 h-6 ${textMuted}`} />
                              )}
                            </div>
                            <p className={`${textMuted} mb-3`}>{item.subtitle}</p>
                            <p className={`text-sm ${textSecondary} leading-relaxed`}>{item.content.overview}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-5 gap-3 mt-4">
                          <div className={`${bgTertiary} p-2 rounded`}>
                            <div className={`text-xs ${textMuted} mb-1`}>LEVEL</div>
                            <span
                              className="px-2 py-1 rounded text-xs font-bold"
                              style={{
                                backgroundColor: item.level === 'strategic'
                                  ? `${getVibrantColor(categoryColors.strategic, isVibrantMode)}20`
                                  : `${getVibrantColor(categoryColors.technical, isVibrantMode)}20`,
                                color: item.level === 'strategic'
                                  ? getVibrantColor(categoryColors.strategic, isVibrantMode)
                                  : getVibrantColor(categoryColors.technical, isVibrantMode)
                              }}
                            >
                              {item.level.toUpperCase()}
                            </span>
                          </div>
                          <div className={`${bgTertiary} p-2 rounded`}>
                            <div className={`text-xs ${textMuted} mb-1`}>SOURCE</div>
                            <div className={`text-sm font-semibold ${textPrimary} truncate`}>{item.source}</div>
                          </div>
                          <div className={`${bgTertiary} p-2 rounded`}>
                            <div className={`text-xs ${textMuted} mb-1`}>DATE</div>
                            <div className={`text-sm font-semibold ${textPrimary}`}>{item.date}</div>
                          </div>
                          <div className={`${bgTertiary} p-2 rounded`}>
                            <div className={`text-xs ${textMuted} mb-1`}>DEPTH</div>
                            <div className="text-sm font-semibold">
                              {item.depth === 'deep' && (
                                <span style={{ color: getVibrantColor(statusColors.success, isVibrantMode) }}>🟢 Deep</span>
                              )}
                              {item.depth === 'building' && (
                                <span style={{ color: getVibrantColor(statusColors.warning, isVibrantMode) }}>🟡 Building</span>
                              )}
                              {item.depth === 'shallow' && (
                                <span style={{ color: getVibrantColor(statusColors.error, isVibrantMode) }}>🔴 Shallow</span>
                              )}
                            </div>
                          </div>
                          <div className={`${bgTertiary} p-2 rounded`}>
                            <div className={`text-xs ${textMuted} mb-1`}>EVIDENCE</div>
                            <div className="text-sm font-bold" style={{ color: getVibrantColor(statusColors.success, isVibrantMode) }}>
                              🔗 {item.evidenceCount}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 mt-4">
                          {item.tags.slice(0, 6).map(tag => (
                            <span
                              key={tag}
                              className={`px-2 py-1 rounded text-xs font-semibold ${isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-700'
                                }`}
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-6 space-y-6">

                          {/* DIAGRAMS */}
                          {item.content.diagrams.map((diagram, idx) => (
                            <div
                              key={idx}
                              className={`rounded-lg p-6 border-2`}
                              style={{
                                backgroundColor: isDark ? `${topicColor}10` : `${topicColor}08`,
                                borderColor: topicColor
                              }}
                            >
                              <h4 className={`text-lg font-bold ${textPrimary} mb-4 flex items-center gap-2`}>
                                <Map className="w-5 h-5" style={{ color: topicColor }} />
                                {diagram.title}
                              </h4>
                              <div className={`${isDark ? 'bg-slate-800' : 'bg-white'} rounded-lg p-6`}>
                                <div className="mermaid">
                                  {diagram.mermaid}
                                </div>
                              </div>
                            </div>
                          ))}

                          {/* TECHNICAL DETAILS */}
                          <div>
                            <h4 className={`text-lg font-bold ${textPrimary} mb-4 flex items-center gap-2`}>
                              <Zap className="w-5 h-5" style={{ color: getVibrantColor(categoryColors.delivery, isVibrantMode) }} />
                              Technical Details
                            </h4>
                            <div className="space-y-3">
                              {item.content.technicalDetails.map((detail, idx) => (
                                <div
                                  key={idx}
                                  className={`${bgTertiary} rounded-lg p-4 border-l-4`}
                                  style={{ borderColor: topicColor }}
                                >
                                  <p className={`${textSecondary} text-sm leading-relaxed`}>
                                    {detail.split('**').map((part, i) =>
                                      i % 2 === 0 ? part : <strong key={i} style={{ color: topicColor }}>{part}</strong>
                                    )}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* KEY TAKEAWAYS */}
                          <div
                            className="rounded-lg p-5 border-2"
                            style={{
                              backgroundColor: isDark ? `${getVibrantColor(statusColors.warning, isVibrantMode)}15` : `${getVibrantColor(statusColors.warning, isVibrantMode)}10`,
                              borderColor: getVibrantColor(statusColors.warning, isVibrantMode)
                            }}
                          >
                            <h4 className={`text-lg font-bold mb-3 flex items-center gap-2`} style={{ color: getVibrantColor(statusColors.warning, isVibrantMode) }}>
                              ⚡ Key Takeaways
                            </h4>
                            <ul className="space-y-2">
                              {item.content.keyTakeaways.map((takeaway, idx) => (
                                <li key={idx} className="flex items-start gap-3">
                                  <span className="mt-1 text-lg flex-shrink-0" style={{ color: getVibrantColor(statusColors.warning, isVibrantMode) }}>→</span>
                                  <span className={`${textSecondary} text-sm`}>{takeaway}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {/* REFERENCE LINKS */}
                          <div
                            className="rounded-lg p-5 border-2"
                            style={{
                              backgroundColor: isDark ? `${getVibrantColor(categoryColors.technical, isVibrantMode)}15` : `${getVibrantColor(categoryColors.technical, isVibrantMode)}10`,
                              borderColor: getVibrantColor(categoryColors.technical, isVibrantMode)
                            }}
                          >
                            <div className="flex items-center justify-between mb-4">
                              <h4 className={`text-lg font-bold flex items-center gap-2`} style={{ color: getVibrantColor(categoryColors.technical, isVibrantMode) }}>
                                📎 Reference Links
                              </h4>
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={<Plus className="w-4 h-4" />}
                                onClick={() => {
                                  openAddLinkModal(item.id);
                                }}
                              >
                                Add Link
                              </Button>
                            </div>

                            {item.links.length === 0 ? (
                              <p className={`${textMuted} text-sm text-center py-4`}>
                                No links yet. Click "Add Link" above.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {item.links.map(link => (
                                  <a
                                    key={link.id}
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${isDark ? 'bg-slate-700/50 border-slate-600 hover:border-indigo-500' : 'bg-white border-slate-200 hover:border-indigo-400'
                                      }`}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {link.type === 'gitlab' && <GitBranch className="w-5 h-5" style={{ color: getVibrantColor(categoryColors.delivery, isVibrantMode) }} />}
                                    {link.type === 'docs' && <FileText className="w-5 h-5" style={{ color: getVibrantColor(categoryColors.strategic, isVibrantMode) }} />}
                                    {link.type === 'video' && <Youtube className="w-5 h-5" style={{ color: getVibrantColor(statusColors.error, isVibrantMode) }} />}
                                    {link.type === 'diagram' && <Map className="w-5 h-5" style={{ color: getVibrantColor(statusColors.success, isVibrantMode) }} />}
                                    {link.type === 'external' && <ExternalLink className="w-5 h-5" style={{ color: getVibrantColor(categoryColors.technical, isVibrantMode) }} />}

                                    <div className="flex-1">
                                      <div className={`font-semibold ${textPrimary} text-sm`}>{link.title}</div>
                                      <div className={`text-xs ${textMuted} font-mono break-all`}>{link.url}</div>
                                      {link.description && <div className={`text-xs ${textMuted} mt-1`}>{link.description}</div>}
                                    </div>

                                    <span
                                      className="px-3 py-1 rounded text-xs font-bold uppercase"
                                      style={{
                                        backgroundColor: `${topicColor}20`,
                                        color: topicColor
                                      }}
                                    >
                                      {link.type}
                                    </span>
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>

                        </div>
                      )}
                    </div>
                  </UnifiedCard>
                );
              })}

            </div>
          </div>
        </div>
      </div>

      {/* ADD LINK MODAL with Compass styling */}
      {showAddLinkModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeAddLinkModal}>
          <div className={`${bgSecondary} rounded-xl shadow-2xl max-w-xl w-full p-5 border ${borderPrimary}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-sm font-bold ${textPrimary}`}>Add Reference Link</h3>
              <button onClick={closeAddLinkModal} className={`p-2 rounded-lg ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-100'}`}>
                <X className={`w-6 h-6 ${textMuted}`} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className={`block text-xs font-semibold ${textPrimary} mb-1`}>Link Type</label>
                <select
                  value={newLink.type}
                  onChange={(e) => setNewLink({ ...newLink, type: e.target.value as any })}
                  className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300'
                    } focus:outline-none focus:border-indigo-500`}
                >
                  <option value="gitlab">📋 GitLab Issue/MR/Epic</option>
                  <option value="docs">📚 Documentation</option>
                  <option value="diagram">🗺️ Diagram</option>
                  <option value="video">🎥 Video</option>
                  <option value="notes">📝 Notes</option>
                  <option value="external">🔗 External</option>
                </select>
              </div>

              <div>
                <label className={`block text-xs font-semibold ${textPrimary} mb-1`}>Title</label>
                <input
                  type="text"
                  placeholder="e.g. Instrumentor Epic"
                  value={newLink.title}
                  onChange={(e) => setNewLink({ ...newLink, title: e.target.value })}
                  className={`w-full px-3 py-2 rounded-lg border text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300'
                    } focus:outline-none focus:border-indigo-500`}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold ${textPrimary} mb-1`}>URL</label>
                <input
                  type="text"
                  placeholder="https://..."
                  value={newLink.url}
                  onChange={(e) => setNewLink({ ...newLink, url: e.target.value })}
                  className={`w-full px-4 py-3 rounded-lg border-2 font-mono text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300'
                    } focus:outline-none focus:border-indigo-500`}
                />
              </div>

              <div>
                <label className={`block text-xs font-semibold ${textPrimary} mb-1`}>Description (Optional)</label>
                <textarea
                  placeholder="Brief description..."
                  value={newLink.description}
                  onChange={(e) => setNewLink({ ...newLink, description: e.target.value })}
                  rows={2}
                  className={`w-full px-4 py-3 rounded-lg border-2 text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-slate-100' : 'bg-white border-slate-300'
                    } focus:outline-none focus:border-indigo-500`}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleAddLink}
                  disabled={!newLink.title || !newLink.url}
                  fullWidth
                >
                  💾 Save Link
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={closeAddLinkModal}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlatformKnowledge;