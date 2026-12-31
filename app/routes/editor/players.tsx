import { PlayersExplorer } from '@/components/editor/players/PlayersExplorer';
import { usePageTitle } from '@/hooks/use-page-title';
import { useTranslation } from '@/i18n/i18n';

const Players = () => {
    const { t } = useTranslation();
    usePageTitle(t('header.players'));

    return (
        <div className='flex flex-1 flex-col gap-4 p-4 lg:p-6'>
            <PlayersExplorer />
        </div>
    );
};

export default Players;
