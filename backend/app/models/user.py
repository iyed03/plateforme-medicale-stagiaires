from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, Date
from sqlalchemy.sql import func
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="stagiaire")  # stagiaire, supervisor, admin
    is_active = Column(Boolean, default=True)
    
    # Champs pour les spécialités médicales
    medical_specialty = Column(String, nullable=True)  # Spécialité du médecin/stagiaire
    mission_start_date = Column(Date, nullable=True)  # Date de début de mission
    mission_end_date = Column(Date, nullable=True)    # Date de fin de mission
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

