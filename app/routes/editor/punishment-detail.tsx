import { PunishmentDetailView } from '@/components/editor/punishments/PunishmentDetailView';
import { WidgetEmptyState } from '@/components/editor/shared/WidgetEmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useDaiana } from '@/hooks/daiana';
import { usePageTitle } from '@/hooks/use-page-title';
import { useTranslation } from '@/i18n/i18n';
import { PunishmentQueryRequest, PunishmentQueryResponse } from '@/protocol/punishment';
import { usePunishmentStore } from '@/store/punishment-store';
import { ArrowLeft, Gavel } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';

const PunishmentDetailPage = () => {
    const { roomId, punishmentId } = useParams();
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();

    const parsedId = Number(punishmentId);
    const punishmentLabel = punishmentId ? `#${punishmentId}` : undefined;
    usePageTitle(t('header.punishments'), {
        subtitle: punishmentLabel,
        documentTitle: punishmentLabel ? `${punishmentLabel} · ${t('header.punishments')}` : t('header.punishments'),
    });

    const punishment = usePunishmentStore((state) => state.punishments.find((p) => p.id === parsedId));
    const setPunishments = usePunishmentStore((state) => state.setPunishments);

    const [loading, setLoading] = useState(false);
    const [attemptedFetch, setAttemptedFetch] = useState(false);

    useEffect(() => {
        if (!parsedId || Number.isNaN(parsedId)) return;
        if (punishment || attemptedFetch || !serverApi || !isAuthenticated) return;

        let cancelled = false;
        setLoading(true);

        const request = PunishmentQueryRequest.create({
            page: 1,
            pageSize: 100,
        });

        serverApi
            .sendRequest(request, PunishmentQueryRequest, PunishmentQueryResponse)
            .then((res) => {
                if (cancelled) return;
                setPunishments(res.punishments, res.pagination ?? null);
            })
            .catch((err) => {
                if (!cancelled) console.error('Failed to load punishment detail:', err);
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                    setAttemptedFetch(true);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [attemptedFetch, isAuthenticated, parsedId, punishment, serverApi, setPunishments]);

    const backPath = roomId ? `/editor/${roomId}/punishments` : '/editor/punishments';

    return (
        <div className='flex flex-1 flex-col gap-4 p-4 lg:p-6'>
            {loading && !punishment ? (
                <div className='mx-auto w-full max-w-7xl space-y-4'>
                    <Skeleton className='h-12 w-full rounded-xl' />
                    <div className='grid grid-cols-1 gap-6 lg:grid-cols-12'>
                        <Skeleton className='h-80 w-full rounded-xl lg:col-span-5' />
                        <Skeleton className='h-80 w-full rounded-xl lg:col-span-7' />
                    </div>
                </div>
            ) : punishment ? (
                <PunishmentDetailView punishment={punishment} variant='page' />
            ) : (
                <Card className='mx-auto w-full max-w-xl'>
                    <CardContent className='flex flex-col items-center gap-4 py-10'>
                        <WidgetEmptyState
                            icon={<Gavel />}
                            title={t('punishments.notFound')}
                            description={t('punishments.notFoundDesc', { id: punishmentId ?? '?' })}
                        />
                        <Button
                            variant='outline'
                            size='sm'
                            render={
                                <Link to={backPath}>
                                    <ArrowLeft className='size-3.5' />
                                    {t('punishments.backToList')}
                                </Link>
                            }
                        />
                    </CardContent>
                </Card>
            )}
        </div>
    );
};

export default PunishmentDetailPage;
