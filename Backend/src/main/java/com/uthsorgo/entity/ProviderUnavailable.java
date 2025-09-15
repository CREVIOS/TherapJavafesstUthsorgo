package com.uthsorgo.entity;

import com.uthsorgo.user.ProviderUser;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.UUID;

@Entity
@Table(name = "provider_unavailable", indexes = {
        @Index(name = "idx_provider_unavailable_date", columnList = "provider_id, unavailable_date")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProviderUnavailable {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @NotNull(message = "Provider is required")
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "provider_id", nullable = false, referencedColumnName = "user_id")
    private ProviderUser provider;

    @NotNull(message = "Unavailable date is required")
    @Column(name = "unavailable_date", nullable = false)
    private LocalDate unavailableDate;

    @Column(name = "start_time")
    private LocalTime startTime;

    @Column(name = "end_time")
    private LocalTime endTime;

    @Size(max = 100, message = "Reason must be at most 100 characters")
    @Column(name = "reason", length = 100)
    private String reason;

    public boolean isAllDayUnavailable() {
        return startTime == null && endTime == null;
    }

    public boolean isUnavailableDuring(LocalTime checkStart, LocalTime checkEnd) {
        if (isAllDayUnavailable()) {
            return true;
        }
        
        if (startTime == null || endTime == null) {
            return false;
        }
        
        return !this.endTime.isBefore(checkStart) && !this.startTime.isAfter(checkEnd);
    }
}