import { TrendingUp } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { useDaiana } from '@/hooks/daiana';
import { useEffect, useState } from 'react';
import { OnlineSnapshotQueryRequest, OnlineSnapshotQueryResponse } from '@/protocol/statistics';

export const description = 'A simple area chart';

const chartConfig = {
    desktop: {
        label: 'Desktop',
        color: 'var(--chart-1)',
    },
} satisfies ChartConfig;

export const PlayerStatistics = () => {
    const { serverApi, isAuthenticated } = useDaiana();
    const [response, setResponse] = useState<OnlineSnapshotQueryResponse | null>(null);

    useEffect(() => {
        if (!serverApi || !isAuthenticated) {
            return;
        }

        const now = new Date().getTime();
        const yesterday = new Date(now - 24 * 60 * 60 * 1000).getTime();

        let request = OnlineSnapshotQueryRequest.create({
            serverName: 'Server 1',
            fromTimestamp: yesterday,
            toTimestamp: now,
            limit: 100,
        });

        console.log('Sending OnlineSnapshotQueryRequest:', request);

        serverApi
            .sendRequest(request, OnlineSnapshotQueryRequest, OnlineSnapshotQueryResponse)
            .then((response) => {
                console.log('Received OnlineSnapshotQueryResponse:', response);
                setResponse(response);
            })
            .catch((error) => {
                console.error('Error sending OnlineSnapshotQueryRequest:', error);
            });
    }, [isAuthenticated, serverApi]);

    if (!response || response.snapshots.length === 0) {
        return <div>No data available</div>;
    }

    const maxOnline = Math.max(...response.snapshots.map((s) => s.onlineCount), 1);
    // Doble de techo redondeado al siguiente par
    const yMax = Math.ceil(maxOnline) * 1.5;
    const yTicks = Array.from({ length: yMax / 2 + 1 }, (_, i) => i * 2); // [0, 2, 4, ...]

    return (
        <Card>
            <CardHeader>
                <CardTitle>Area Chart</CardTitle>
                <CardDescription>Showing total visitors for the last 6 months</CardDescription>
            </CardHeader>
            <CardContent>
                <ChartContainer config={chartConfig}>
                    <AreaChart
                        accessibilityLayer
                        data={response.snapshots}
                        margin={{
                            left: 12,
                            right: 12,
                        }}
                    >
                        <CartesianGrid vertical={true} />
                        <XAxis dataKey='recordedAt' tickLine={false} axisLine={false} tickMargin={8} />
                        <YAxis
                            domain={[0, yMax]}
                            ticks={yTicks}
                            allowDecimals={false}
                            tickLine={false}
                            axisLine={false}
                            tickMargin={8}
                        />
                        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator='line' />} />
                        <Area
                            dataKey='onlineCount'
                            type='natural'
                            fill='var(--color-desktop)'
                            fillOpacity={0.4}
                            stroke='var(--color-desktop)'
                        />
                    </AreaChart>
                </ChartContainer>
            </CardContent>
            <CardFooter>
                <div className='flex w-full items-start gap-2 text-sm'>
                    <div className='grid gap-2'>
                        <div className='flex items-center gap-2 leading-none font-medium'>
                            Trending up by 5.2% this month <TrendingUp className='h-4 w-4' />
                        </div>
                        <div className='flex items-center gap-2 leading-none text-muted-foreground'>
                            January - June 2024
                        </div>
                    </div>
                </div>
            </CardFooter>
        </Card>
    );
};
