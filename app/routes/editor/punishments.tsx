import { PunishmentsExplorer } from '@/components/editor/punishments/PunishmentsExplorer';

const Punishments = () => {
    return (
        <div className='flex flex-1 flex-col gap-4 p-4 lg:p-6'>
            <PunishmentsExplorer />
        </div>
    );
};

export default Punishments;
