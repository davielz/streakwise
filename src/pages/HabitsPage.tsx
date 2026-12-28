import React, { useState } from 'react';
import { IonButton, IonContent, IonIcon, IonPage } from '@ionic/react';
import { checkmarkCircleOutline } from 'ionicons/icons';
import AppHeader from '../components/AppHeader';
import HabitCard from '../components/HabitCard';
import HabitFormModal from '../components/HabitFormModal';
import { useHabitStore } from '../store/useHabitStore';
import type { HabitFormInput, HabitWithMeta } from '../types/habit';

const HabitsPage: React.FC = () => {
  const habits = useHabitStore((s) => s.habits);
  const createHabit = useHabitStore((s) => s.createHabit);
  const updateHabit = useHabitStore((s) => s.updateHabit);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitWithMeta | null>(null);

  const openCreateForm = () => {
    setEditingHabit(null);
    setIsFormOpen(true);
  };

  const openEditForm = (habit: HabitWithMeta) => {
    setEditingHabit(habit);
    setIsFormOpen(true);
  };

  const handleSave = async (input: HabitFormInput, editingId: string | null) => {
    if (editingId) {
      await updateHabit(editingId, input);
    } else {
      await createHabit(input);
    }
  };

  return (
    <IonPage>
      <AppHeader onAddHabit={openCreateForm} />
      <IonContent fullscreen>
        {habits.length === 0 ? (
          <div className="sw-empty-state">
            <IonIcon
              icon={checkmarkCircleOutline}
              className="sw-empty-icon"
              aria-hidden="true"
            />
            <h1 className="sw-empty-title">Belum ada habit</h1>
            <IonButton color="primary" onClick={openCreateForm}>
              Buat habit
            </IonButton>
          </div>
        ) : (
          <div className="sw-habit-list">
            {habits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                onCardClick={openEditForm}
              />
            ))}
          </div>
        )}

        <HabitFormModal
          isOpen={isFormOpen}
          editingHabit={editingHabit}
          onClose={() => {
            setIsFormOpen(false);
            setEditingHabit(null);
          }}
          onSave={handleSave}
        />
      </IonContent>
    </IonPage>
  );
};

export default HabitsPage;
