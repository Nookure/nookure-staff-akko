import { ActionsExplorer } from '@/components/editor/actions/ActionsExplorer';
import { usePageTitle } from '@/hooks/use-page-title';
import { useTranslation } from '@/i18n/i18n';

const Actions = () => {
    const { t } = useTranslation();
    usePageTitle(t('header.actions'));

    return (
        <div className='flex flex-1 flex-col gap-4 p-4 lg:p-6'>
            <ActionsExplorer />
        </div>
    );
};

export default Actions;
