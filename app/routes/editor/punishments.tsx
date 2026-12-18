import { PunishmentsExplorer } from '@/components/editor/punishments/PunishmentsExplorer';
import { usePageTitle } from '@/hooks/use-page-title';
import { useTranslation } from '@/i18n/i18n';

const Punishments = () => {
    const { t } = useTranslation();
    usePageTitle(t('header.punishments'));

    return (
        <div className='flex flex-1 flex-col gap-4 p-4 lg:p-6'>
            <PunishmentsExplorer />
        </div>
    );
};

export default Punishments;
