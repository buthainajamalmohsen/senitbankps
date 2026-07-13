import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, MessageSquare, TrendingUp, TrendingDown, Minus, User, Tag, Globe } from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface ConversationAnalytic {
    id: string;
    content: string; // Will use last message
    sentiment: string;
    agent_name: string;
    main_type: string;
    sub_type1: string;
    language: string;
    created_at: string;
}

interface SentimentStats {
    total: number;
    positive: number;
    negative: number;
    neutral: number;
}

const COLORS = {
    Positive: 'hsl(var(--positive))',
    Negative: 'hsl(var(--negative))',
    Neutral: 'hsl(var(--neutral))'
};

export default function ConversationsDashboard() {
    const [conversations, setConversations] = useState<ConversationAnalytic[]>([]);
    const [stats, setStats] = useState<SentimentStats>({ total: 0, positive: 0, negative: 0, neutral: 0 });
    const [loading, setLoading] = useState(true);

    // Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [agentFilter, setAgentFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');

    useEffect(() => {
        fetchConversations();
    }, []);

    const fetchConversations = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('conversations' as any)
                .select('*, conversation_messages(*), profiles(full_name)')
                .order('created_at', { ascending: false });

            if (error) throw error;

            if (data) {
                const mappedData: ConversationAnalytic[] = (data as any[]).map(conv => {
                    const messages = conv.conversation_messages || [];
                    const lastMessage = messages.length > 0 ?
                        messages.sort((a: any, b: any) => new Date(b.sent_at).getTime() - new Date(a.sent_at).getTime())[0].content
                        : "No messages";

                    // Capitalize first letter of sentiment for the UI
                    const rawSentiment = conv.sentiment || 'neutral';
                    const capSentiment = rawSentiment.charAt(0).toUpperCase() + rawSentiment.slice(1);

                    return {
                        id: conv.id,
                        content: lastMessage,
                        sentiment: capSentiment,
                        agent_name: conv.profiles?.full_name || conv.assigned_to || 'Auto', // fallback
                        main_type: conv.category || 'Uncategorized',
                        sub_type1: conv.channel || 'whatsapp',
                        language: 'العربية', // Defaulting to Arabic for now
                        created_at: conv.created_at
                    };
                });

                setConversations(mappedData);
                calculateStats(mappedData);
            }
        } catch (error) {
            console.error('Error fetching conversations:', error);
        } finally {
            setLoading(false);
        }
    };

    const calculateStats = (data: ConversationAnalytic[]) => {
        const total = data.length;
        const positive = data.filter(c => c.sentiment === 'Positive').length;
        const negative = data.filter(c => c.sentiment === 'Negative').length;
        const neutral = data.filter(c => c.sentiment === 'Neutral').length;

        setStats({ total, positive, negative, neutral });
    };

    // Get unique agents and types for filters
    const agents = Array.from(new Set(conversations.map(c => c.agent_name))).filter(Boolean);
    const types = Array.from(new Set(conversations.map(c => c.main_type))).filter(Boolean);

    const pieData = [
        { name: 'Positive', value: stats.positive, color: COLORS.Positive },
        { name: 'Negative', value: stats.negative, color: COLORS.Negative },
        { name: 'Neutral', value: stats.neutral, color: COLORS.Neutral }
    ];

    const filteredConversations = conversations.filter(conv => {
        const matchesSearch = conv.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
            conv.id.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesAgent = agentFilter === 'all' || conv.agent_name === agentFilter;
        const matchesType = typeFilter === 'all' || conv.main_type === typeFilter;

        return matchesSearch && matchesAgent && matchesType;
    });

    const getSentimentBadge = (sentiment: string) => {
        const variants: Record<string, "default" | "destructive" | "secondary"> = {
            Positive: "default",
            Negative: "destructive",
            Neutral: "secondary"
        };

        return (
            <Badge variant={variants[sentiment]} className="gap-1">
                {sentiment === 'Positive' ? <TrendingUp className="h-3 w-3" /> :
                    sentiment === 'Negative' ? <TrendingDown className="h-3 w-3" /> :
                        <Minus className="h-3 w-3" />}
                {sentiment === 'Positive' ? 'Positive' : sentiment === 'Negative' ? 'Negative' : 'Neutral'}
            </Badge>
        );
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    return (
        <div className="container mx-auto p-6 space-y-6" dir="rtl">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Conversations dashboard (advanced)</h1>
                    <p className="text-muted-foreground">Data-rich analysis: staff, problem types, and languages</p>
                </div>
                <MessageSquare className="h-12 w-12 text-primary" />
            </div>

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total conversations</CardTitle>
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold" data-numeric>{stats.total.toLocaleString()}</div>
                    </CardContent>
                </Card>
                <Card className="border-r-4 border-r-positive">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Positive</CardTitle>
                        <TrendingUp className="h-4 w-4 text-positive" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-positive" data-numeric>{stats.positive}</div>
                    </CardContent>
                </Card>
                <Card className="border-r-4 border-r-negative">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Negative</CardTitle>
                        <TrendingDown className="h-4 w-4 text-negative" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-negative" data-numeric>{stats.negative}</div>
                    </CardContent>
                </Card>
                <Card className="border-r-4 border-r-neutral">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Neutral</CardTitle>
                        <Minus className="h-4 w-4 text-neutral" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-neutral" data-numeric>{stats.neutral}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts Section */}
            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Sentiment distribution</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={pieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {pieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{
                                        background: "hsl(var(--popover))",
                                        border: "1px solid hsl(var(--border))",
                                        borderRadius: "var(--radius)",
                                        color: "hsl(var(--popover-foreground))",
                                    }}
                                />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>The most frequent problem types</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={types.slice(0, 5).map(t => ({
                                name: t,
                                count: conversations.filter(c => c.main_type === t).length
                            }))}>
                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                <XAxis dataKey="name" fontSize={12} stroke="hsl(var(--muted-foreground))" />
                                <YAxis stroke="hsl(var(--muted-foreground))" />
                                <Tooltip
                                    contentStyle={{
                                        background: "hsl(var(--popover))",
                                        border: "1px solid hsl(var(--border))",
                                        borderRadius: "var(--radius)",
                                        color: "hsl(var(--popover-foreground))",
                                    }}
                                />
                                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

            {/* Filters and Table */}
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                        <CardTitle>Conversation log</CardTitle>
                        <div className="flex flex-wrap gap-2 w-full md:w-auto">
                            <Input
                                placeholder="Search..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full md:w-64"
                            />
                            <Select value={agentFilter} onValueChange={setAgentFilter}>
                                <SelectTrigger className="w-full md:w-40">
                                    <SelectValue placeholder="Employee" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All staff</SelectItem>
                                    {agents.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <Select value={typeFilter} onValueChange={setTypeFilter}>
                                <SelectTrigger className="w-full md:w-40">
                                    <SelectValue placeholder="Type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All types</SelectItem>
                                    {types.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border overflow-hidden">
                        <Table>
                            <TableHeader className="bg-muted/50">
                                <TableRow>
                                    <TableHead className="text-right">Employee</TableHead>
                                    <TableHead className="text-right">Problem type</TableHead>
                                    <TableHead className="text-right">Sentiment</TableHead>
                                    <TableHead className="text-right">Language</TableHead>
                                    <TableHead className="text-right">Text preview</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredConversations.slice(0, 50).map((conv) => (
                                    <TableRow key={conv.id} className="hover:bg-muted/30">
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <User className="h-4 w-4 text-muted-foreground" />
                                                <span className="font-medium">{conv.agent_name || 'Auto'}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="text-sm font-semibold">{conv.main_type}</span>
                                                <span className="text-xs text-muted-foreground">{conv.sub_type1}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>{getSentimentBadge(conv.sentiment)}</TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-1 text-xs">
                                                <Globe className="h-3 w-3" />
                                                {conv.language}
                                            </div>
                                        </TableCell>
                                        <TableCell className="max-w-xs truncate text-xs text-muted-foreground" title={conv.content}>
                                            {conv.content}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                    <div className="mt-4 text-sm text-center text-muted-foreground">
                        عرض {Math.min(filteredConversations.length, 50)} من أصل {filteredConversations.length} محادثة
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
